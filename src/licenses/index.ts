import { createHash, randomUUID } from "node:crypto";
import express, { type Request, type RequestHandler, type Router } from "express";
import { z } from "zod";
import type { Env } from "../config/env.js";
import {
  creditsOf,
  LICENSE_GRACE_DAYS,
  LICENSE_OFFLINE_GRACE_MS,
  LICENSE_PLANS,
  planBuyUrl,
  licenseProductIds,
  planByDigistoreId,
  LICENSE_RECHECK_MS,
  type LicensePlan,
} from "../config/services.js";
import { log } from "../lib/log.js";
import { FailureThrottle } from "../lib/rateLimit.js";
import type { Store } from "../lib/store.js";
import type { Pipeline, Prepared } from "../services/pipeline.js";
import { inputJsonSchema, toolNameOf } from "../services/common.js";
import { createDigistoreApi, digistoreSignature, phpPostFields, safeEqualString, type DigistoreApi, type PurchaseFacts } from "./digistore.js";
import { LicenseStore, type LicenseRow, type LicenseState } from "./store.js";

/**
 * Prepaid licenses sold through Digistore24 (docs/DIGISTORE.md):
 *  - the customer activates once with order id + license key (both from the Digistore e-mail); we verify them with the
 *    read-only Digistore API and keep only a hash of the key
 *  - every call with the key costs creditsOf(service) credits, debited atomically BEFORE any upstream call
 *  - the IPN (signed + secret header) only flags an order for re-checking (refund/chargeback block at once); the
 *    authoritative state always comes from the Digistore API, so unconfirmed IPN field names cannot grant anything
 */

export const LICENSE_HEADER = "x-license-key";
const KEY_RE = /^[A-Za-z0-9][A-Za-z0-9-]{7,99}$/;
const ORDER_RE = /^[A-Za-z0-9-]{4,40}$/;

export const ActivateInput = z.strictObject({
  order_id: z.string().trim().regex(ORDER_RE, "Digistore order id (letters, digits, dashes)"),
  license_key: z.string().trim().regex(KEY_RE, "license key (letters, digits, dashes)"),
});

export const hashKey = (key: string) => createHash("sha256").update(`license:${key}`).digest("hex");

const parseTime = (s: string): Date | null => {
  const d = new Date(/^\d{4}-\d{2}-\d{2} \d/.test(s) ? s.replace(" ", "T") : s);
  return Number.isNaN(d.getTime()) ? null : d;
};
const addMonths = (d: Date, m: number) => {
  const x = new Date(d.getTime());
  x.setUTCMonth(x.getUTCMonth() + m);
  return x;
};
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

export type DeriveError = "wrong_product" | "unknown_plan" | "no_payment";

/** The state of a license, derived only from what the Digistore API reports. */
export function deriveState(f: PurchaseFacts, now: Date): LicenseState | { error: DeriveError } {
  if (!licenseProductIds().includes(f.productId)) return { error: "wrong_product" };
  const plan = planByDigistoreId(f.planId, f.productId);
  if (!plan) return { error: "unknown_plan" };
  const last = f.payments.at(-1);
  const lastAt = last ? parseTime(last.at) : null;
  if (!last || !lastAt) return { error: "no_payment" };
  let end: Date;
  if (plan.periodMonths) {
    const paid = f.paidUntil ? parseTime(`${f.paidUntil}T23:59:59Z`) : null;
    end = addDays(paid ?? addMonths(lastAt, plan.periodMonths), LICENSE_GRACE_DAYS);
  } else {
    end = addDays(lastAt, plan.validDays ?? 365);
  }
  const base = { plan_id: plan.id!, period_key: last.id, period_end: end.toISOString(), credits_total: plan.credits };
  if (f.refunded) return { ...base, status: "blocked", status_reason: "refunded" };
  if (end < now) return { ...base, status: "expired", status_reason: "period_ended" };
  if (!f.licenseValid) return { ...base, status: "blocked", status_reason: "not_valid" };
  return { ...base, status: "active", status_reason: null };
}

/** Public view of a license (no ids, no hashes). */
export function licenseView(row: LicenseRow) {
  const plan = planByDigistoreId(row.plan_id);
  return {
    plan: plan ? { id: plan.id, name: plan.name, recurring: plan.periodMonths !== null } : { id: row.plan_id },
    status: row.status,
    ...(row.status_reason ? { reason: row.status_reason } : {}),
    credits_total: row.credits_total,
    credits_used: row.credits_used,
    credits_left: Math.max(0, row.credits_total - row.credits_used),
    period_end: row.period_end,
  };
}

const MESSAGES = {
  unknown: "Unknown license key. Activate it once with your Digistore order id: POST /api/v1/license/activate.",
  inactive: "This license is not active (ended, refunded or blocked). See GET /api/v1/license for details.",
  exhausted: "Not enough credits left in this period. They are refilled with the next payment; see GET /api/v1/license.",
  unavailable: "License check temporarily unavailable. Nothing was charged. Try again in a few minutes.",
  throttled: "Too many failed license attempts from this client. Try again later.",
  activation: "Order id and license key do not match an active purchase of this product.",
  notPaidYet: "The purchase is valid but no payment has been made yet (for example during a free trial). Credits are granted with the first payment.",
};

type Out = { status: number; body: Record<string, unknown> };

export interface LicensesDeps {
  env: Env;
  store: Store;
  pipeline: Pipeline;
  api?: DigistoreApi;
  now?: () => Date;
}

export function createLicenses(deps: LicensesDeps) {
  const { env, store, pipeline } = deps;
  const clock = deps.now ?? (() => new Date());
  const enabled = Boolean(env.DIGISTORE_API_KEY && env.DIGISTORE_IPN_PASSPHRASE && env.DIGISTORE_IPN_HEADER_SECRET);
  const lstore = new LicenseStore(store.db);
  const api = deps.api ?? (enabled ? createDigistoreApi({ url: env.DIGISTORE_API_URL, apiKey: env.DIGISTORE_API_KEY }) : undefined);
  const useFailures = new FailureThrottle(20, 10 * 60_000);
  const activationFailures = new FailureThrottle(10, 60 * 60_000);
  const ipnFailures = new FailureThrottle(30, 60_000);
  const checking = new Map<string, Promise<LicenseRow | "unavailable">>();

  /** Bring a license up to date with Digistore when it is stale or flagged by an IPN. */
  async function fresh(row: LicenseRow, key: string): Promise<LicenseRow | "unavailable"> {
    const now = clock();
    const stale = row.recheck === 1 || now.getTime() - Date.parse(row.checked_at) > LICENSE_RECHECK_MS;
    if (!stale) return row;
    const running = checking.get(row.id);
    if (running) return running;
    const p = (async () => {
      const r = await api!.check(row.order_id, key);
      const at = clock().toISOString();
      if (!r.ok && r.reason === "unavailable") {
        lstore.touchFailedCheck(row.id, at);
        // Offline grace: a license that was fine at its last successful check keeps working for a while.
        const ok = row.recheck === 0 && clock().getTime() - Date.parse(row.check_ok_at) <= LICENSE_OFFLINE_GRACE_MS;
        return ok ? lstore.get(row.id)! : "unavailable";
      }
      const s = r.ok ? deriveState(r.facts, clock()) : { error: "not_valid" as const };
      if ("error" in s) lstore.applyState(row.id, { ...row, status: "blocked", status_reason: s.error }, at);
      else lstore.applyState(row.id, s, at);
      return lstore.get(row.id)!;
    })();
    checking.set(row.id, p);
    try {
      return await p;
    } finally {
      checking.delete(row.id);
    }
  }

  /** Find and refresh the license for a key. */
  async function resolve(key: string, ip: string | undefined): Promise<{ row: LicenseRow } | Out> {
    if (!enabled || !api) return { status: 503, body: { error: "licenses_unavailable", message: "Licenses are not enabled on this server." } };
    if (useFailures.blocked(ip)) return { status: 429, body: { error: "license_throttled", message: MESSAGES.throttled } };
    const row = KEY_RE.test(key) ? lstore.byKeyHash(hashKey(key)) : undefined;
    if (!row) {
      useFailures.fail(ip);
      return { status: 401, body: { error: "license_unknown", message: MESSAGES.unknown } };
    }
    const f = await fresh(row, key);
    if (f === "unavailable") return { status: 503, body: { error: "license_check_unavailable", message: MESSAGES.unavailable } };
    return { row: f };
  }

  /** Run one prepared service call paid with license credits (REST and MCP). */
  async function run(key: string, ip: string | undefined, prepared: Prepared, via: "rest" | "mcp"): Promise<Out> {
    const r = await resolve(key, ip);
    if (!("row" in r)) return r;
    const row = r.row;
    const cost = creditsOf(prepared.service.priceUsdc);
    if (row.status !== "active" || Date.parse(row.period_end) < clock().getTime()) {
      return { status: 403, body: { error: "license_inactive", message: MESSAGES.inactive, license: licenseView(row) } };
    }
    if (!lstore.debit(row.id, cost, clock().toISOString())) {
      const now = lstore.get(row.id)!;
      return { status: 402, body: { error: "credits_exhausted", message: MESSAGES.exhausted, credits_needed: cost, license: licenseView(now) } };
    }
    // Budget/rate guard exactly as for paid calls; refused = credits back.
    const reservation = pipeline.reserve(prepared);
    if ("refusal" in reservation) {
      lstore.refund(row.id, cost, row.period_key, clock().toISOString());
      return { status: reservation.refusal.httpStatus, body: { error: reservation.refusal.code, message: `${reservation.refusal.message} No credits were used.` } };
    }
    store.bump(prepared.service.id, `license_call_${via}`);
    try {
      const claim = pipeline.claim(prepared, null)!;
      let out: Out;
      try {
        out = await pipeline.runClaimed(prepared, claim.requestId, claim.resultToken, { paid: false, via, channel: "license" });
      } catch (err) {
        log.error("license call failed unexpectedly", { err, service: prepared.service.id });
        out = { status: 500, body: { error: "internal_error", message: "Internal error. No credits were used." } };
      }
      // Our side or the provider failed: the customer gets the credits back (they never pay for an error).
      const refunded = out.status >= 500;
      if (refunded) lstore.refund(row.id, cost, row.period_key, clock().toISOString());
      const after = lstore.get(row.id)!;
      return { status: out.status, body: { ...out.body, license: { credits_charged: refunded ? 0 : cost, ...licenseView(after) } } };
    } finally {
      reservation.release();
    }
  }

  async function activate(ip: string | undefined, body: unknown): Promise<Out> {
    if (!enabled || !api) return { status: 503, body: { error: "licenses_unavailable", message: "Licenses are not enabled on this server." } };
    if (activationFailures.blocked(ip)) return { status: 429, body: { error: "license_throttled", message: MESSAGES.throttled } };
    const parsed = ActivateInput.safeParse(body ?? {});
    if (!parsed.success) {
      activationFailures.fail(ip);
      return { status: 400, body: { error: "invalid_input", message: "Send order_id and license_key from your Digistore e-mail." } };
    }
    const { order_id, license_key } = parsed.data;
    const keyHash = hashKey(license_key);
    const known = lstore.byOrder(order_id);
    if (known) {
      if (!safeEqualString(known.key_hash, keyHash)) {
        activationFailures.fail(ip);
        return { status: 403, body: { error: "activation_failed", message: MESSAGES.activation } };
      }
      const f = await fresh({ ...known, recheck: 1 }, license_key);
      if (f === "unavailable") return { status: 503, body: { error: "license_check_unavailable", message: MESSAGES.unavailable } };
      return { status: 200, body: { activated: true, license: licenseView(f) } };
    }
    const r = await api.check(order_id, license_key);
    if (!r.ok) {
      if (r.reason === "unavailable") return { status: 503, body: { error: "license_check_unavailable", message: MESSAGES.unavailable } };
      activationFailures.fail(ip);
      return { status: 403, body: { error: "activation_failed", message: MESSAGES.activation } };
    }
    const s = deriveState(r.facts, clock());
    // A genuine key whose first payment is still due (Digistore free trial): no credits yet, but no failed attempt either.
    if ("error" in s && s.error === "no_payment") return { status: 403, body: { error: "license_not_paid_yet", message: MESSAGES.notPaidYet } };
    if ("error" in s || s.status !== "active") {
      activationFailures.fail(ip);
      return { status: 403, body: { error: "activation_failed", message: MESSAGES.activation } };
    }
    const now = clock().toISOString();
    if (!lstore.insert({ id: randomUUID(), key_hash: keyHash, order_id }, s, now)) {
      activationFailures.fail(ip);
      return { status: 403, body: { error: "activation_failed", message: MESSAGES.activation } };
    }
    store.bump("licenses", "activated");
    return { status: 200, body: { activated: true, license: licenseView(lstore.byOrder(order_id)!) } };
  }

  /** Digistore IPN: secret header + official sha_sign; then only flag the order. Answers "OK" as Digistore expects. */
  function ipn(req: Request): { status: number; text: string } {
    if (!enabled) return { status: 503, text: "ERROR: not enabled" };
    const ip = req.ip;
    if (ipnFailures.blocked(ip)) return { status: 429, text: "ERROR: too many failures" };
    // Digistore prefixes the extra header name with "X-" (field "Agent-Auth" arrives as "X-Agent-Auth").
    const header = req.get("x-agent-auth") ?? req.get("agent-auth") ?? "";
    const raw = typeof req.body === "string" ? req.body : "";
    const fields = phpPostFields(raw);
    const sig = fields.get("sha_sign") ?? "";
    const headerOk = safeEqualString(header, env.DIGISTORE_IPN_HEADER_SECRET);
    const sigOk = sig !== "" && safeEqualString(sig.toUpperCase(), digistoreSignature(fields, env.DIGISTORE_IPN_PASSPHRASE));
    if (!headerOk || !sigOk) {
      ipnFailures.fail(ip);
      // Diagnostics without secrets: which header names arrived, whether ours was present and how long it was.
      log.warn("digistore ipn rejected", {
        header_ok: headerOk, header_present: header !== "", header_len: header.length, expected_len: env.DIGISTORE_IPN_HEADER_SECRET.length,
        sha_sign_ok: sigOk, sha_sign_present: sig !== "", header_names: Object.keys(req.headers).filter((h) => !/^(host|content-length|accept-encoding|connection)$/.test(h)).slice(0, 20),
      });
      return { status: 403, text: "ERROR: signature is invalid" };
    }
    const event = (fields.get("event") ?? "").replace(/[^a-z_]/g, "").slice(0, 40) || "unknown";
    store.bump("licenses", `ipn_${event}`);
    if (event === "connection_test") return { status: 200, text: "OK" };
    const product = fields.get("product_id") ?? "";
    if (product && !licenseProductIds().includes(product)) return { status: 200, text: "OK" };
    const order = fields.get("order_id") ?? "";
    if (ORDER_RE.test(order)) {
      const block = event === "on_refund" || event === "on_chargeback" ? event.slice(3) : null;
      lstore.flag(order, block, clock().toISOString());
    }
    return { status: 200, text: "OK" };
  }

  /** Public price list: plans and the credit price of every enabled service, plus input schemas for the dashboard. */
  function plans() {
    return {
      enabled,
      buy_url: env.DIGISTORE_BUY_URL,
      buy_url_de: env.DIGISTORE_BUY_URL_DE,
      credit_note: "1 credit = 1 US cent of the per-call list price, rounded up. Unused credits expire at the end of the paid period.",
      plans: LICENSE_PLANS.map((p: LicensePlan) => ({
        id: p.key,
        name: p.name,
        kind: p.kind,
        available: p.id !== null,
        first_eur: p.firstEur,
        next_eur: p.nextEur,
        period_months: p.periodMonths,
        valid_days: p.validDays,
        credits: p.credits,
        buy_url: planBuyUrl(p, env.DIGISTORE_BUY_URL),
        buy_url_de: planBuyUrl(p, env.DIGISTORE_BUY_URL_DE, "de"),
      })),
      services: pipeline.services
        .filter((s) => pipeline.isEnabled(s))
        .map((s) => ({
          id: s.id,
          name: s.name,
          summary: s.summary,
          path: s.route,
          mcp_tool: toolNameOf(s.id),
          credits: creditsOf(s.priceUsdc),
          price_usdc: s.priceUsdc,
          input_schema: inputJsonSchema(s.inputSchema),
          example_request: s.example,
        })),
    };
  }

  /** License key from X-License-Key, or Authorization: Bearer <key> (for clients that only set bearer tokens). */
  function keyOf(req: Request): string | undefined {
    const h = req.get(LICENSE_HEADER)?.trim();
    if (h) return h;
    const auth = req.get("authorization") ?? "";
    return auth.startsWith("Bearer ") ? auth.slice(7).trim() || undefined : undefined;
  }

  /** REST: a request that carries a license key is served from credits and never reaches x402. */
  const restStep: RequestHandler = async (req, res, next) => {
    const key = keyOf(req);
    if (!key) return next();
    const prepared = (res.locals as { prepared?: Prepared }).prepared;
    if (!prepared) return void res.status(400).json({ error: "invalid_input", message: "Request body failed validation. No credits were used." });
    const out = await run(key, req.ip, prepared, "rest");
    if (typeof out.body.request_id === "string") res.setHeader("X-Request-Id", out.body.request_id);
    res.status(out.status).json(out.body);
  };

  const router: Router = express.Router();
  router.get("/api/v1/plans", (_req, res) => void res.json(plans()));
  router.post("/api/v1/license/activate", async (req, res) => {
    const out = await activate(req.ip, req.body);
    res.status(out.status).json(out.body);
  });
  router.get("/api/v1/license", async (req, res) => {
    const key = keyOf(req);
    if (!key) return void res.status(401).json({ error: "license_missing", message: "Send your license key in the X-License-Key header." });
    const r = await resolve(key, req.ip);
    if (!("row" in r)) return void res.status(r.status).json(r.body);
    res.json({ license: licenseView(r.row) });
  });
  router.post("/api/v1/digistore/ipn", express.text({ type: "application/x-www-form-urlencoded", limit: "64kb" }), (req, res) => {
    const out = ipn(req);
    res.status(out.status).type("text/plain").send(out.text);
  });
  router.all(["/api/v1/digistore/ipn", "/api/v1/license/activate"], (_req, res) => {
    res.setHeader("Allow", "POST");
    res.status(405).json({ error: "method_not_allowed", message: "Use POST." });
  });

  return {
    enabled: () => enabled,
    router,
    restStep,
    keyOf,
    run,
    status: resolve,
    purge: (days: number) => lstore.purge(days, clock()),
    counts: () => lstore.counts(),
    plans,
  };
}

export type Licenses = ReturnType<typeof createLicenses>;
