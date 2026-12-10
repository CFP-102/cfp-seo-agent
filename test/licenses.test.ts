import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { buildTestApp, fakeFetch, fixture } from "./helpers.js";
import { fakeFacilitator, start } from "./x402helpers.js";
import { afterFeesEur, CREDIT_USD, creditsOf, LICENSE_PLANS, netEur, SERVICE_CONFIG } from "../src/config/services.js";
import { createDigistoreApi, digistoreSignature, phpPostFields, type DigistoreApi, type PurchaseFacts } from "../src/licenses/digistore.js";
import { deriveState, hashKey } from "../src/licenses/index.js";
import { SERVICES } from "../src/services/index.js";

const PASS = "p".repeat(48);
const HDR = "h".repeat(48);
const KEY = "ABCD-EFGH-1234-5678";
const ORDER = "ORD12345";
const ENV = { DIGISTORE_IPN_PASSPHRASE: PASS, DIGISTORE_IPN_HEADER_SECRET: HDR, DIGISTORE_API_KEY: "k".repeat(48), TRUST_PROXY: "1" };

const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000);
const facts = (over: Partial<PurchaseFacts> = {}): PurchaseFacts => ({
  licenseValid: true,
  productId: "781603",
  planId: "1588688",
  paidUntil: daysFromNow(25).toISOString().slice(0, 10),
  payments: [{ id: "tx1", at: daysFromNow(-5).toISOString() }],
  refunded: false,
  ...over,
});

/** Fake Digistore: valid only for KEY/ORDER; state can be changed between calls. */
function fakeApi(state: { facts: PurchaseFacts; down?: boolean }) {
  const calls: string[] = [];
  const api: DigistoreApi = {
    async check(order, key) {
      calls.push(`${order}:${key}`);
      if (state.down) return { ok: false, reason: "unavailable" };
      if (order !== ORDER || key !== KEY) return { ok: false, reason: "invalid" };
      return { ok: true, facts: state.facts };
    },
  };
  return { api, calls };
}

const json = (body: unknown, headers: Record<string, string> = {}) => ({ method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

function setup(opts: { facts?: PurchaseFacts; facilitator?: boolean } = {}) {
  const state = { facts: opts.facts ?? facts(), down: false };
  const fa = fakeApi(state);
  const ff = fakeFetch(fixture("google-ads-search-volume.json"));
  const events: string[] = [];
  const built = buildTestApp({ fetchImpl: ff.impl, env: ENV, digistoreApi: fa.api, facilitator: opts.facilitator ? fakeFacilitator(events) : undefined });
  return { ...built, state, fa, ff, events };
}

const activate = (base: string, body: unknown = { order_id: ORDER, license_key: KEY }, ip = "9.9.9.9") => fetch(base + "/api/v1/license/activate", json(body, { "x-forwarded-for": ip }));
const metrics = (base: string, key?: string) => fetch(base + "/api/v1/keyword-metrics", json({ keywords: ["laufschuhe"] }, key ? { "x-license-key": key } : {}));

function ipnBody(fields: Record<string, string>, pass = PASS) {
  const m = new Map(Object.entries(fields));
  const sig = digistoreSignature(m, pass);
  return new URLSearchParams({ ...fields, sha_sign: sig }).toString();
}
const ipn = (base: string, body: string, header = HDR) => fetch(base + "/api/v1/digistore/ipn", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "agent-auth": header }, body });

describe("license pricing", () => {
  it("one credit never costs more than CREDIT_USD upstream (worst case, every service)", () => {
    for (const c of Object.values(SERVICE_CONFIG)) {
      expect(c.worstCaseUsd / creditsOf(c.priceUsdc), c.id).toBeLessThanOrEqual(CREDIT_USD);
    }
  });

  it("every plan stays profitable even with 40 % affiliate commission and all credits on the most expensive service (1 USD <= 1 EUR)", () => {
    const worstPerCredit = Math.max(...SERVICES.map((s) => SERVICE_CONFIG[s.id]!.worstCaseUsd / creditsOf(s.priceUsdc)));
    for (const p of LICENSE_PLANS) {
      const worst = p.credits * worstPerCredit;
      expect(netEur(p.firstEur), `${p.id} first payment`).toBeGreaterThan(worst);
      if (p.nextEur !== null) expect(netEur(p.nextEur), `${p.id} later payments`).toBeGreaterThan(worst);
    }
  });

  it("pricier plans give more credits per euro (subscriptions and packs separately)", () => {
    for (const kind of ["abo", "pack"] as const) {
      const list = LICENSE_PLANS.filter((p) => p.kind === kind).sort((a, b) => a.firstEur - b.firstEur);
      for (let i = 1; i < list.length; i++) expect(list[i]!.credits / list[i]!.firstEur, list[i]!.key).toBeGreaterThan(list[i - 1]!.credits / list[i - 1]!.firstEur);
    }
  });

  it("affiliate commission base = gross minus VAT minus Digistore fee (19.99 EUR -> 14.22 EUR)", () => {
    expect(afterFeesEur(19.99)).toBeCloseTo(14.22, 2);
    expect(netEur(19.99)).toBeCloseTo(14.22 * 0.6, 1);
  });

  it("plan keys and Digistore plan ids are unique", () => {
    expect(new Set(LICENSE_PLANS.map((p) => p.key)).size).toBe(LICENSE_PLANS.length);
    const ids = LICENSE_PLANS.map((p) => p.id).filter(Boolean);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("credits = list price in US cents, rounded up, at least 1", () => {
    expect(creditsOf("0.12")).toBe(12);
    expect(creditsOf("0.025")).toBe(3);
    expect(creditsOf("0.003")).toBe(1);
    expect(creditsOf("0.02")).toBe(2);
  });
});

describe("digistore signature (official sha_sign.php algorithm)", () => {
  it("sorts keys, skips empty values and sha_sign, appends the passphrase to every pair, upper-case sha512", () => {
    const m = new Map([["b", "2"], ["a", "1"], ["empty", ""], ["sha_sign", "X"], ["SHASIGN", "Y"], ["Z", "0"]]);
    const expected = createHash("sha512").update(`Z=0PWa=1PWb=2PW`).digest("hex").toUpperCase();
    expect(digistoreSignature(m, "PW")).toBe(expected);
  });

  it("parses bracket keys like PHP $_POST + http_build_query(RFC3986)", () => {
    const m = phpPostFields("x=1&arr%5Ba%5D=b%20c&arr%5Bd%5D=e");
    expect(m.get("x")).toBe("1");
    expect(m.get("arr")).toBe("a=b%20c&d=e");
  });
});

describe("deriveState", () => {
  it("active subscription: period from paid_until + grace, credits of the plan", () => {
    const s = deriveState(facts(), new Date());
    expect(s).toMatchObject({ status: "active", plan_id: "1588688", credits_total: 220, period_key: "tx1" });
  });
  it("rejects other products, unknown plans and orders without payment", () => {
    expect(deriveState(facts({ productId: "1" }), new Date())).toEqual({ error: "wrong_product" });
    // German product 782570: its own plan ids (stored as the shared plan id); a plan id of the other product does not count.
    expect(deriveState(facts({ productId: "782570", planId: "1590414" }), new Date())).toMatchObject({ status: "active", plan_id: "1588688", credits_total: 220 });
    expect(deriveState(facts({ productId: "782570", planId: "1588688" }), new Date())).toEqual({ error: "unknown_plan" });
    expect(deriveState(facts({ productId: "781603", planId: "1590414" }), new Date())).toEqual({ error: "unknown_plan" });
    // Pack products 782635 (EN) / 782609 (DE); earlier pack plans in the subscription products still activate (legacy).
    expect(deriveState(facts({ productId: "782635", planId: "1590529", paidUntil: null }), new Date())).toMatchObject({ status: "active", credits_total: 300 });
    expect(deriveState(facts({ productId: "782609", planId: "1590498", paidUntil: null }), new Date())).toMatchObject({ status: "active", credits_total: 300 });
    expect(deriveState(facts({ productId: "782570", planId: "1590415", paidUntil: null }), new Date())).toMatchObject({ status: "active", credits_total: 300 });
    expect(deriveState(facts({ productId: "782635", planId: "1590498" }), new Date())).toEqual({ error: "unknown_plan" });
    expect(deriveState(facts({ planId: "999" }), new Date())).toEqual({ error: "unknown_plan" });
    expect(deriveState(facts({ payments: [] }), new Date())).toEqual({ error: "no_payment" });
  });
  it("refund blocks, ended period expires, invalid license blocks", () => {
    expect(deriveState(facts({ refunded: true }), new Date())).toMatchObject({ status: "blocked", status_reason: "refunded" });
    expect(deriveState(facts({ paidUntil: daysFromNow(-10).toISOString().slice(0, 10) }), new Date())).toMatchObject({ status: "expired" });
    expect(deriveState(facts({ licenseValid: false }), new Date())).toMatchObject({ status: "blocked" });
  });
  it("one-time plan is valid 365 days after payment", () => {
    const s = deriveState(facts({ planId: "1588691", paidUntil: null }), new Date());
    expect(s).toMatchObject({ status: "active", credits_total: 300 });
    expect(Date.parse((s as { period_end: string }).period_end)).toBeGreaterThan(daysFromNow(350).getTime());
  });
});

describe("license activation", () => {
  it("activates with order id + key, stores only a hash of the key, is idempotent", async () => {
    const { app, store } = setup();
    const base = await start(app);
    const res = await activate(base);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.license).toMatchObject({ status: "active", credits_total: 220, credits_left: 220 });
    const dump = JSON.stringify(store.db.prepare("SELECT * FROM licenses").all());
    expect(dump).not.toContain(KEY);
    expect(dump).toContain(hashKey(KEY));
    expect((await activate(base)).status).toBe(200);
    expect(store.db.prepare("SELECT COUNT(*) AS n FROM licenses").get()).toEqual({ n: 1 });
  });

  it("valid key during a free trial (no payment yet): clear message, no credits, no row, not counted as a failed attempt", async () => {
    const { app, store } = setup({ facts: facts({ payments: [] }) });
    const base = await start(app);
    for (let i = 0; i < 12; i++) {
      const res = await activate(base);
      expect(res.status).toBe(403);
      expect((await res.json()).error).toBe("license_not_paid_yet");
    }
    expect(store.db.prepare("SELECT COUNT(*) AS n FROM licenses").get()).toEqual({ n: 0 });
  });

  it("wrong key, wrong order or bad input: same generic 403/400, then throttled", async () => {
    const { app } = setup();
    const base = await start(app);
    const r1 = await activate(base, { order_id: ORDER, license_key: "WRONG-KEY-0000" });
    expect(r1.status).toBe(403);
    const msg = (await r1.json()).message;
    const r2 = await activate(base, { order_id: "OTHER123", license_key: KEY });
    expect(r2.status).toBe(403);
    expect((await r2.json()).message).toBe(msg); // same answer: does not reveal which part was wrong
    expect((await activate(base, { order_id: "<script>", license_key: KEY })).status).toBe(400);
    for (let i = 0; i < 10; i++) await activate(base, { order_id: ORDER, license_key: `WRONG-KEY-${i}000` });
    expect((await activate(base)).status).toBe(429);
  });

  it("refuses wrong product, unknown plan, refunded or ended orders", async () => {
    for (const f of [facts({ productId: "42" }), facts({ planId: "1" }), facts({ refunded: true }), facts({ paidUntil: daysFromNow(-30).toISOString().slice(0, 10) })]) {
      const { app } = setup({ facts: f });
      expect((await activate(await start(app))).status).toBe(403);
    }
  });

  it("Digistore unreachable: 503, nothing stored", async () => {
    const { app, state, store } = setup();
    state.down = true;
    expect((await activate(await start(app))).status).toBe(503);
    expect(store.db.prepare("SELECT COUNT(*) AS n FROM licenses").get()).toEqual({ n: 0 });
  });

  it("is off (503) without the Digistore secrets", async () => {
    const { app } = buildTestApp({ fetchImpl: fakeFetch({}).impl });
    const base = await start(app);
    expect((await activate(base)).status).toBe(503);
    expect((await metrics(base, KEY)).status).toBe(503);
  });

  it("config: all three secrets or none, each long enough", async () => {
    const { loadEnv } = await import("../src/config/env.js");
    expect(() => loadEnv({ NODE_ENV: "test", DIGISTORE_API_KEY: "x" })).toThrow(/all of/);
    expect(() => loadEnv({ NODE_ENV: "test", ...ENV, DIGISTORE_IPN_PASSPHRASE: "short" })).toThrow(/24/);
  });
});

describe("license calls", () => {
  it("debits credits before the upstream call and reports what is left; no x402 payment needed", async () => {
    const { app, ff, events } = setup({ facilitator: true });
    const base = await start(app);
    await activate(base);
    const res = await metrics(base, KEY);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.license).toMatchObject({ credits_charged: 12, credits_used: 12, credits_left: 208 });
    expect(ff.calls).toHaveLength(1);
    expect(events.filter((e) => e !== "upstream")).toHaveLength(0); // facilitator never contacted
    // Without a key the same route still asks for x402 payment.
    expect((await metrics(base)).status).toBe(402);
  });

  it("not enough credits: 402 credits_exhausted, no upstream call", async () => {
    const { app, ff, store } = setup();
    const base = await start(app);
    await activate(base);
    store.db.prepare("UPDATE licenses SET credits_used = credits_total - 5").run();
    const res = await metrics(base, KEY);
    expect(res.status).toBe(402);
    expect((await res.json()).error).toBe("credits_exhausted");
    expect(ff.calls).toHaveLength(0);
  });

  it("unknown key: 401 without upstream call, repeated failures are throttled", async () => {
    const { app, ff } = setup();
    const base = await start(app);
    const r = await metrics(base, "NOPE-NOPE-NOPE");
    expect(r.status).toBe(401);
    for (let i = 0; i < 20; i++) await metrics(base, "NOPE-NOPE-NOPE");
    expect((await metrics(base, "NOPE-NOPE-NOPE")).status).toBe(429);
    expect(ff.calls).toHaveLength(0);
  });

  it("invalid input is refused before credits are touched", async () => {
    const { app, store } = setup();
    const base = await start(app);
    await activate(base);
    const res = await fetch(base + "/api/v1/keyword-metrics", json({ keywords: [] }, { "x-license-key": KEY }));
    expect(res.status).toBe(400);
    expect(store.db.prepare("SELECT credits_used FROM licenses").get()).toEqual({ credits_used: 0 });
  });

  it("upstream failure gives the credits back", async () => {
    const state = { facts: facts(), down: false };
    const fa = fakeApi(state);
    const ff = fakeFetch({ status_code: 50000, status_message: "Internal Error", tasks: [] }, { status: 500 });
    const { app, store } = buildTestApp({ fetchImpl: ff.impl, env: ENV, digistoreApi: fa.api });
    const base = await start(app);
    await activate(base);
    const res = await metrics(base, KEY);
    expect(res.status).toBeGreaterThanOrEqual(500);
    expect((await res.json()).license.credits_charged).toBe(0);
    expect(store.db.prepare("SELECT credits_used FROM licenses").get()).toEqual({ credits_used: 0 });
  });

  it("a new payment (new period) refills the credits on the next re-check", async () => {
    const { app, store, state } = setup();
    const base = await start(app);
    await activate(base);
    await metrics(base, KEY);
    state.facts = facts({ payments: [...state.facts.payments, { id: "tx2", at: new Date().toISOString() }] });
    store.db.prepare("UPDATE licenses SET recheck = 1").run();
    const body = await (await metrics(base, KEY)).json();
    expect(body.license).toMatchObject({ credits_used: 12, credits_left: 208 });
  });

  it("Digistore down: recently checked license keeps working, flagged one does not", async () => {
    const { app, store, state } = setup();
    const base = await start(app);
    await activate(base);
    state.down = true;
    store.db.prepare("UPDATE licenses SET checked_at = '2000-01-01T00:00:00.000Z'").run();
    expect((await metrics(base, KEY)).status).toBe(200);
    store.db.prepare("UPDATE licenses SET recheck = 1").run();
    expect((await metrics(base, KEY)).status).toBe(503);
  });

  it("GET /api/v1/license shows the credits; MCP with the key uses credits", async () => {
    const { app } = setup();
    const base = await start(app);
    await activate(base);
    const st = await (await fetch(base + "/api/v1/license", { headers: { "x-license-key": KEY } })).json();
    expect(st.license.credits_left).toBe(220);
    const c = new Client({ name: "t", version: "1" });
    await c.connect(new StreamableHTTPClientTransport(new URL(base + "/mcp"), { requestInit: { headers: { "x-license-key": KEY } } }));
    const tools = (await c.listTools()).tools;
    expect(tools.map((t) => t.name)).toContain("license_status");
    expect(tools.find((t) => t.name === "keyword_metrics")!.description).toMatch(/12 credit/);
    const out = await c.callTool({ name: "keyword_metrics", arguments: { keywords: ["laufschuhe"] } });
    expect(out.isError).toBeFalsy();
    const status = await c.callTool({ name: "license_status", arguments: {} });
    expect(JSON.stringify(status.content)).toContain('\\"credits_left\\":208');
    await c.close();
  });

  it("public plans endpoint lists plans and per-service credits", async () => {
    const { app } = setup();
    const p = await (await fetch((await start(app)) + "/api/v1/plans")).json();
    expect(p.plans.map((x: { id: string }) => x.id)).toEqual(LICENSE_PLANS.map((x) => x.key));
    expect(p.services.find((s: { id: string }) => s.id === "keyword-metrics").credits).toBe(12);
  });
});

describe("digistore IPN", () => {
  const fields = { event: "on_refund", order_id: ORDER, product_id: "781603", api_mode: "live" };

  it("rejects a missing/wrong header or a wrong signature, accepts a correct one with OK", async () => {
    const { app } = setup();
    const base = await start(app);
    expect((await ipn(base, ipnBody({ event: "connection_test" }), "wrong")).status).toBe(403);
    expect((await ipn(base, ipnBody({ event: "connection_test" }, "other-pass"))).status).toBe(403);
    // Digistore sends the extra header with an "X-" prefix.
    const xs = await fetch(base + "/api/v1/digistore/ipn", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "x-agent-auth": HDR }, body: ipnBody({ event: "connection_test" }) });
    expect(xs.status).toBe(200);
    const ok = await ipn(base, ipnBody({ event: "connection_test" }));
    expect(ok.status).toBe(200);
    expect(await ok.text()).toBe("OK");
  });

  it("a tampered field breaks the signature", async () => {
    const { app } = setup();
    const base = await start(app);
    const body = ipnBody(fields).replace("on_refund", "on_payment");
    expect((await ipn(base, body)).status).toBe(403);
  });

  it("refund blocks the license at once; payment only flags a re-check", async () => {
    const { app, store } = setup();
    const base = await start(app);
    await activate(base);
    expect((await ipn(base, ipnBody({ ...fields, event: "on_payment" }))).status).toBe(200);
    expect(store.db.prepare("SELECT status, recheck FROM licenses").get()).toEqual({ status: "active", recheck: 1 });
    expect((await ipn(base, ipnBody(fields))).status).toBe(200);
    expect(store.db.prepare("SELECT status FROM licenses").get()).toEqual({ status: "blocked" });
  });

  it("IPN data never creates a license and other products are ignored", async () => {
    const { app, store } = setup();
    const base = await start(app);
    await ipn(base, ipnBody({ event: "on_payment", order_id: "NEW99999", product_id: "781603", license_key: "X-1234-5678" }));
    await ipn(base, ipnBody({ ...fields, product_id: "12345" }));
    expect(store.db.prepare("SELECT COUNT(*) AS n FROM licenses").get()).toEqual({ n: 0 });
  });

  it("only POST with a small body", async () => {
    const { app } = setup();
    const base = await start(app);
    expect((await fetch(base + "/api/v1/digistore/ipn")).status).toBe(405);
    const big = await ipn(base, "a=" + "x".repeat(70_000));
    expect(big.status).toBe(413);
  });
});

describe("digistore API client", () => {
  it("sends the key only in the X-DS-API-KEY header, reads result/data envelopes", async () => {
    const seen: { url: string; headers: Record<string, string> }[] = [];
    const impl = (async (url: string, init: RequestInit) => {
      seen.push({ url, headers: init.headers as Record<string, string> });
      const data = url.includes("validateLicenseKey")
        ? { is_license_valid: "Y", is_license_key_found: "Y", product_id: 781603, paid_until: "2027-01-02" }
        : { payplan_id: "1588688", transaction_list: [{ id: 5, type: "payment", created_at: "2026-12-02 10:00:00" }], buyer: { email: "a@b.c" } };
      return new Response(JSON.stringify({ result: "success", data }), { status: 200 });
    }) as unknown as typeof fetch;
    const api = createDigistoreApi({ url: "https://ds.test/api/call", apiKey: "SECRET", fetchImpl: impl });
    const r = await api.check(ORDER, KEY);
    expect(r).toEqual({ ok: true, facts: { licenseValid: true, productId: "781603", planId: "1588688", paidUntil: "2027-01-02", payments: [{ id: "5", at: "2026-12-02 10:00:00" }], refunded: false } });
    expect(seen.every((s) => !s.url.includes("SECRET") && s.headers["X-DS-API-KEY"] === "SECRET")).toBe(true);
  });

  it("error envelope on HTTP 200 = invalid; bad API key or network = unavailable", async () => {
    const mk = (body: unknown) => createDigistoreApi({ url: "https://ds.test", apiKey: "k", fetchImpl: (async () => new Response(JSON.stringify(body))) as unknown as typeof fetch });
    expect(await mk({ result: "error", code: 4 }).check(ORDER, KEY)).toEqual({ ok: false, reason: "invalid" });
    expect(await mk({ result: "error", code: 2 }).check(ORDER, KEY)).toEqual({ ok: false, reason: "unavailable" });
    const down = createDigistoreApi({ url: "https://ds.test", apiKey: "k", fetchImpl: (async () => { throw new Error("x"); }) as unknown as typeof fetch });
    expect(await down.check(ORDER, KEY)).toEqual({ ok: false, reason: "unavailable" });
  });
});

describe("pricing page, dashboard and license OpenAPI", () => {
  it("serve with a strict CSP, no inline code, all placeholders filled, credits from config", async () => {
    const { app } = setup();
    const base = await start(app);
    for (const [path, script] of [["/de/preise", "/aff.js"], ["/de/konto", "/konto.js"], ["/de/partner", "/aff.js"], ["/pricing", "/aff.js"], ["/account", "/konto-i18n-en.js|/konto.js"], ["/partners", "/aff.js"]] as const) {
      const res = await fetch(base + path);
      expect(res.status, path).toBe(200);
      const csp = res.headers.get("content-security-policy") ?? "";
      expect(csp).toContain("script-src 'self'");
      expect(csp).not.toMatch(/unsafe-inline|unsafe-eval/);
      const html = await res.text();
      expect(html, path).not.toMatch(/\{\{[A-Z_0-9]+\}\}/);
      expect(html, path).not.toMatch(/\son[a-z]+=|style=/);
      const scripts = [...html.matchAll(/<script[^>]*>/g)].map((m) => m[0]);
      expect(scripts).toEqual([...(script ? script.split("|") : []), "/nav.js"].map((x) => `<script src="${x}" defer>`));
    }
    const pricing = await (await fetch(base + "/de/preise")).text();
    for (const p of LICENSE_PLANS) expect(pricing).toContain(`${p.credits.toLocaleString("de-DE")} Credits`);
    // Return policy shown on the sales page must match Digistore (60 days).
    expect(pricing).toContain("60 Tage Geld-zurück-Garantie");
    // One software only (Digistore: no bundle of product types); general open-data helpers are not listed on the sales page.
    expect(pricing).toContain("Eine einzige Leistung");
    for (const name of ["Weather Forecast", "ECB Exchange Rates", "EU VAT Number Check", "Public Holidays", "Open Data Catalog"]) expect(pricing).not.toContain(name);
    // Every buy button preselects its own Digistore payment plan.
    // Owner decision 2026-12-09: subscriptions are sold through the English product 781603 on German pages too (the German
    // duplicate 782570 was never approved); one-time packs keep the German product 782609 there.
    for (const p of LICENSE_PLANS) expect(pricing).toContain(p.kind === "pack" ? `https://www.checkout-ds24.com/product/782609/?plan=${p.idDe}` : `https://www.checkout-ds24.com/product/781603/?plan=${p.id}`);
    expect(pricing).not.toMatch(/product\/(782570|782635)/);
    const pricingEn = await (await fetch(base + "/pricing")).text();
    for (const p of LICENSE_PLANS) expect(pricingEn).toContain(`https://www.checkout-ds24.com/product/${p.kind === "pack" ? "782635" : "781603"}/?plan=${p.id}`);
    expect(pricingEn).not.toMatch(/product\/(782570|782609)/);
  });

  it("partner page: commission per plan at the 40 % maximum, partner link to the subscription product", async () => {
    const { app } = setup();
    const base = await start(app);
    const html = await (await fetch(base + "/de/partner")).text();
    expect(html).toContain("40 %");
    // German partner links land on the German pricing page (via the German pack product 782609).
    expect(html).toContain("https://www.checkout-ds24.com/redir/782609/DEINE-ID/");
    expect(html).toContain("Ein Link für alles");
    expect(await (await fetch(base + "/partners")).text()).toContain("https://www.checkout-ds24.com/redir/781603/YOUR-ID/");
    // Growth 19.99 EUR: (19.99 / 1.19 - (7.9 % + 1 EUR)) * 40 % = 5.68 EUR per payment
    expect(html).toContain("5,68\u00a0€");
    for (const p of LICENSE_PLANS) expect(html).toContain(p.name.de);
  });

  it("affiliate script validates ids, inserts no HTML and only rewrites Digistore or own pricing links", () => {
    const { readFileSync } = require("node:fs") as typeof import("node:fs");
    const js = readFileSync(new URL("../public/aff.js", import.meta.url), "utf8");
    expect(js).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function|localStorage|sessionStorage|document\.cookie|fetch\(/);
    expect(js).toContain("/^[A-Za-z0-9_.-]{1,64}$/");
  });

  it("dashboard script never inserts HTML and only talks to our own API", () => {
    const { readFileSync } = require("node:fs") as typeof import("node:fs");
    const js = readFileSync(new URL("../public/konto.js", import.meta.url), "utf8");
    expect(js).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/);
    expect(js.match(/fetch\(/g)).toHaveLength(1);
    expect(js).toContain("fetch(path,");
    for (const m of js.matchAll(/api\("(?:GET|POST)", "([^"]+)"/g)) expect(m[1]).toMatch(/^\/api\/v1\//);
  });

  it("dashboard CSV export neutralises spreadsheet formulas from third-party data", () => {
    const { readFileSync } = require("node:fs") as typeof import("node:fs");
    const js = readFileSync(new URL("../public/konto.js", import.meta.url), "utf8");
    const body = js.slice(js.indexOf("function csvCell"), js.indexOf("function toCsv"));
    // Rebuild the function in isolation and run it.
    const csvCell = new Function(body + "; return csvCell;")() as (v: unknown) => string;
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe('"\'=HYPERLINK(""http://x"")"');
    expect(csvCell("+1")).toBe('"\'+1"');
    expect(csvCell("@SUM(A1)")).toBe('"\'@SUM(A1)"');
    expect(csvCell(-3.5)).toBe("-3,5");
    expect(csvCell(null)).toBe('""');
  });

  it("license OpenAPI: valid 3.1 shape, X-License-Key auth, at most 30 operations (ChatGPT limit)", async () => {
    const { app } = setup();
    const doc = await (await fetch((await start(app)) + "/openapi-license.json")).json();
    expect(doc.openapi).toBe("3.1.0");
    expect(doc.components.securitySchemes.license).toEqual({ type: "apiKey", in: "header", name: "X-License-Key" });
    const ops = Object.values(doc.paths as Record<string, Record<string, unknown>>).flatMap((p) => Object.keys(p));
    expect(ops.length).toBeLessThanOrEqual(30);
    expect(doc.paths["/api/v1/website-check"].post.summary).toMatch(/4 credits/);
    expect(JSON.stringify(doc)).not.toMatch(/x402|PAYMENT-SIGNATURE/);
  });
});

describe("Digistore trust badge (US approval)", () => {
  const SRC = "https://www.digistore24.com/trusted-badge/12345/abcdef/salespage";
  it("only the sales and thank-you pages (DE/EN) load Digistore's badge script; all other pages stay strict", async () => {
    const { app } = buildTestApp({ fetchImpl: fakeFetch(fixture("google-ads-search-volume.json")).impl, env: { ...ENV, DIGISTORE_TRUSTBADGE_SALES_SRC: SRC, DIGISTORE_TRUSTBADGE_THANKS_SRC: SRC + "2" } });
    const base = await start(app);
    const pricing = await fetch(base + "/pricing");
    expect(await pricing.text()).toContain(`<script src="${SRC}"></script>`);
    expect(pricing.headers.get("content-security-policy")).toContain("script-src 'self' https://*.digistore24.com");
    const account = await fetch(base + "/account");
    expect(await account.text()).toContain(`<script src="${SRC}2"></script>`);
    expect(await (await fetch(base + "/de/preise")).text()).toContain(`<script src="${SRC}"></script>`);
    expect(await (await fetch(base + "/de/konto")).text()).toContain(`<script src="${SRC}2"></script>`);
    // Dedicated thank-you pages: badge, Digistore charge note, delivery steps, no unreplaced placeholders.
    for (const [path, charge] of [["/thanks", "The charge is made by Digistore24"], ["/de/danke", "Die Abbuchung erfolgt durch Digistore24"]]) {
      const html = await (await fetch(base + path)).text();
      expect(html, path).toContain(`<script src="${SRC}2"></script>`);
      expect(html, path).toContain(charge);
      expect(html, path).not.toMatch(/\{\{[A-Z_]+\}\}/);
    }
    // Order language passed by Digistore picks the thank-you page; nothing else is a redirect target.
    const r1 = await fetch(base + "/thanks?lang=de", { redirect: "manual" });
    expect([r1.status, r1.headers.get("location")]).toEqual([302, "/de/danke"]);
    const r2 = await fetch(base + "/de/danke?language=EN", { redirect: "manual" });
    expect([r2.status, r2.headers.get("location")]).toEqual([302, "/thanks"]);
    expect((await fetch(base + "/thanks?lang=en", { redirect: "manual" })).status).toBe(200);
    expect((await fetch(base + "/thanks?lang=//evil.example", { redirect: "manual" })).status).toBe(200);
    for (const path of ["/", "/de/", "/partners", "/de/partner", "/ai-check", "/de/ki-check"]) {
      const res = await fetch(base + path);
      expect(res.headers.get("content-security-policy"), path).toContain("script-src 'self';");
      expect(await res.text(), path).not.toContain("digistore24.com/trusted");
    }
  });

  it("rejects badge URLs outside Digistore's domains", async () => {
    const { loadEnv } = await import("../src/config/env.js");
    expect(() => loadEnv({ ...process.env, DIGISTORE_TRUSTBADGE_SALES_SRC: "https://evil.example.com/x.js" } as NodeJS.ProcessEnv)).toThrow();
    expect(() => loadEnv({ ...process.env, DIGISTORE_TRUSTBADGE_SALES_SRC: 'https://www.digistore24.com/x"><script>' } as NodeJS.ProcessEnv)).toThrow();
  });
});
