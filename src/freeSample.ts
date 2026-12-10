import { z } from "zod";
import { serviceConfig } from "./config/services.js";
import { clientKey } from "./lib/rateLimit.js";
import type { Store } from "./lib/store.js";
import { keywordString } from "./services/common.js";
import type { Pipeline } from "./services/pipeline.js";
import type { ServiceDefinition } from "./services/types.js";

/**
 * Free samples, no payment, so a new agent can try the data:
 *  - POST /api/v1/free-sample: ONE keyword of the keyword-metrics service (legacy route)
 *  - POST /api/v1/free-sample/{service-id}: one call of any single-call service priced up to FREE_SAMPLE_MAX_PRICE_USDC
 * Abuse limits (all in memory, never persisted):
 *  - `perClient` samples (default 1) per client and service per UTC day (IPv6 clients are keyed by /64, so rotating addresses inside a prefix does not help)
 *  - one global daily cap on real (non-cached) upstream calls, shared by all samples
 *  - samples only ever use the normal cost guard (daily/monthly DataForSEO budget, upstream rate), and are booked in the ledger
 *  - concurrent requests from one client cannot slip through twice (in-flight marker)
 *  - failed upstream calls do not use up the client's sample
 */
export const FREE_SAMPLE_SERVICE_ID = "keyword-metrics";

export const FreeSampleInput = z.strictObject({
  keyword: keywordString.refine((k) => k.length <= 60, "keyword must be at most 60 characters"),
  location_code: z.number().int().min(1000).max(99_999_999).optional(),
  language_code: z.string().trim().regex(/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/).optional(),
});

export interface FreeSampleDeps {
  pipeline: Pipeline;
  store: Store;
  /** 0 = feature off. Real upstream calls per UTC day, in total. */
  dailyLimit: number;
  /** Samples per client and service per UTC day (default 1). */
  perClient?: number;
  /** Optional temporary limits that apply while `now < until`; 0 keeps the normal value. */
  boost?: { limit: number; perClient?: number; until: Date };
  /** Legacy one-keyword keyword-metrics sample on POST /api/v1/free-sample (off by default). */
  legacyKeyword?: boolean;
  now?: () => Date;
}

/** Per-service samples: any single-call service priced at or below this amount (packages never). */
export const FREE_SAMPLE_MAX_PRICE_USDC = 0.05;
/** Samples only for services whose worst-case upstream cost is at most this (2026-12-01: keeps costly calls such as backlinks paid-only). */
export const FREE_SAMPLE_MAX_UPSTREAM_USD = 0.02;
/** Failed samples per client and UTC day before further samples are refused. */
export const MAX_FAILED_SAMPLES_PER_CLIENT = 3;

export function createFreeSample(deps: FreeSampleDeps) {
  const { pipeline, store } = deps;
  const clock = deps.now ?? (() => new Date());
  const boosted = () => Boolean(deps.boost) && clock() < deps.boost!.until;
  const limit = () => (boosted() && deps.boost!.limit > 0 ? deps.boost!.limit : deps.dailyLimit);
  const perClient = () => Math.max(1, boosted() && (deps.boost!.perClient ?? 0) > 0 ? deps.boost!.perClient! : (deps.perClient ?? 1));
  let day = "";
  let used = new Map<string, number>();
  let inflight = new Set<string>();
  let failures = new Map<string, number>();
  let upstreamToday = 0;

  const roll = () => {
    const d = clock().toISOString().slice(0, 10);
    if (d !== day) {
      day = d;
      used = new Map();
      failures = new Map();
      upstreamToday = 0;
    }
  };
  const service = () => pipeline.services.find((s) => s.id === FREE_SAMPLE_SERVICE_ID);
  const on = () => limit() > 0;
  const eligible = (s: ServiceDefinition) => pipeline.isEnabled(s) && !s.extraSteps?.length && !s.executeRemote && !s.executeLocal && serviceConfig(s.id).category !== "content" && Number(s.priceUsdc) <= FREE_SAMPLE_MAX_PRICE_USDC && serviceConfig(s.id).worstCaseUsd <= FREE_SAMPLE_MAX_UPSTREAM_USD;
  const eligibleIds = () => pipeline.services.filter(eligible).map((s) => s.id);

  /** Shared core: limits, budget, one upstream call, ledger. `key` identifies "this client, this sample kind". */
  async function sample(svc: ServiceDefinition, ip: string | undefined, rawInput: unknown, kind: string): Promise<{ status: number; body: Record<string, unknown> }> {
    const prep = pipeline.prepare(svc, rawInput);
    if (!prep.ok) return { status: prep.httpStatus, body: prep.body };
    roll();
    const client = clientKey(ip);
    const key = `${client}|${kind}`;
    // Failed samples are not "used up", so cap them per client: otherwise failing requests could burn the shared budget.
    if ((failures.get(client) ?? 0) >= MAX_FAILED_SAMPLES_PER_CLIENT) {
      return { status: 429, body: { error: "sample_failures", message: "Too many failed samples today for this client. Try again tomorrow (UTC) or use a paid call." } };
    }
    if ((used.get(key) ?? 0) >= perClient()) {
      store.bump(svc.id, "free_sample_refused_client");
      return { status: 429, body: { error: "sample_used", message: `Free samples for this service are limited to ${perClient()} per day per client. Paid calls are not limited this way.` } };
    }
    if (inflight.has(key)) return { status: 429, body: { error: "sample_in_progress", message: "A sample for this client is already running." } };
    const cached = prep.prepared.cached;
    // Same answer for cached and uncached inputs, so the cap does not reveal what others asked for.
    if (upstreamToday >= limit()) {
      store.bump(svc.id, "free_sample_refused_exhausted");
      return { status: 429, body: { error: "sample_exhausted", message: "Today's free samples are used up (UTC). Try again tomorrow or use a paid call." } };
    }

    inflight.add(key);
    if (!cached) upstreamToday++; // reserve the global slot before the call, give it back if nothing was fetched
    const reservation = pipeline.reserve(prep.prepared);
    if ("refusal" in reservation) {
      inflight.delete(key);
      if (!cached) upstreamToday--;
      return { status: reservation.refusal.httpStatus, body: { error: reservation.refusal.code, message: reservation.refusal.message } };
    }
    try {
      const claim = pipeline.claim(prep.prepared, null)!;
      const out = await pipeline.runClaimed(prep.prepared, claim.requestId, claim.resultToken, { paid: false, via: "rest" });
      if (out.status === 200) {
        used.set(key, (used.get(key) ?? 0) + 1);
        store.bump(svc.id, "free_sample");
        // No result_token (no redelivery for free calls) and no `cached` flag (it would reveal other callers' queries).
        const { result_token: _t, cached: _c, ...rest } = out.body;
        return { status: 200, body: { ...rest, sample: true, sample_notice: `Free sample: ${perClient()} per service per day per client. Buy more with a paid call.` } };
      }
      failures.set(client, (failures.get(client) ?? 0) + 1);
      // Give the cap slot back only if the failed call cost nothing upstream.
      const charged = store.get(claim.requestId)?.upstream_cost_usd ?? 0;
      if (!cached && charged === 0) upstreamToday--;
      const { cached: _c2, ...failBody } = out.body;
      return { status: out.status, body: failBody };
    } finally {
      reservation.release();
      inflight.delete(key);
    }
  }

  return {
    enabled: () => on() && (!deps.legacyKeyword || (Boolean(service()) && pipeline.isEnabled(service()!))),
    legacyKeyword: () => Boolean(deps.legacyKeyword),
    /** Samples per client and service today (shown on the AI check page). */
    perClient,
    /** For the public catalog. */
    info: () => (
      roll(),
      {
        ...(deps.legacyKeyword ? { path: "/api/v1/free-sample", service: FREE_SAMPLE_SERVICE_ID } : {}),
        per_client_per_day: perClient(),
        per_service_path: "/api/v1/free-sample/{service-id}",
        per_service_max_price_usdc: String(FREE_SAMPLE_MAX_PRICE_USDC),
        per_service_eligible: eligibleIds(),
        available_today: upstreamToday < limit(),
      }
    ),
    isEligible: (id: string) => {
      const s = pipeline.services.find((x) => x.id === id);
      return !!s && on() && eligible(s);
    },

    /** Legacy sample: ONE keyword of keyword-metrics. */
    async run(ip: string | undefined, body: unknown): Promise<{ status: number; body: Record<string, unknown> }> {
      if (on() && !deps.legacyKeyword) {
        return { status: 410, body: { error: "no_free_sample", message: `The one-keyword ${FREE_SAMPLE_SERVICE_ID} sample has ended. Use POST /api/v1/free-sample/{service-id} (single-call services up to ${FREE_SAMPLE_MAX_PRICE_USDC} USDC, see /api/v1/services) or the free preflight.` } };
      }
      const svc = service();
      if (!svc || !on() || !pipeline.isEnabled(svc)) return { status: 404, body: { error: "not_found" } };
      const parsed = FreeSampleInput.safeParse(body ?? {});
      if (!parsed.success) {
        return { status: 400, body: { error: "invalid_input", message: "Send exactly one keyword.", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) } };
      }
      return sample(svc, ip, { keywords: [parsed.data.keyword], location_code: parsed.data.location_code, language_code: parsed.data.language_code }, FREE_SAMPLE_SERVICE_ID);
    },

    /** `perClient` free calls per service per client per day, with the service's normal input; only cheap single-call services. */
    async runService(ip: string | undefined, serviceId: string, body: unknown): Promise<{ status: number; body: Record<string, unknown> }> {
      const svc = pipeline.services.find((s) => s.id === serviceId);
      if (!svc || !on()) return { status: 404, body: { error: "not_found" } };
      if (!eligible(svc)) {
        return { status: 403, body: { error: "no_free_sample", message: `No free sample for ${svc.id}: samples cover single-call data services up to ${FREE_SAMPLE_MAX_PRICE_USDC} USDC. Use a paid call.` } };
      }
      return sample(svc, ip, body ?? {}, `svc:${svc.id}`);
    },
  };
}

export type FreeSample = ReturnType<typeof createFreeSample>;
