import { describe, expect, it } from "vitest";
import locales from "../src/config/locales.json" with { type: "json" };
import { checkLocale } from "../src/config/locales.js";
import { crc32, deflateRawSync } from "node:zlib";
import { PLAN_SOURCES } from "../src/config/services.js";
import { nearestStation, simulatedKml } from "../src/services/shootLocationCheck.js";
import { createWeatherForecast, findPlace, forecastFor } from "../src/services/weatherForecast.js";
import { assessDns, checkDns, dnsCheck, SIMULATED, type DnsRaw } from "../src/services/dnsCheck.js";

/** Minimal zip with one deflated entry, like the DWD .kmz files. */
function kmz(kml: string): Buffer {
  const raw = Buffer.from(kml, "latin1"), data = deflateRawSync(raw), file = Buffer.from("f.kml");
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(8, 8); local.writeUInt32LE(crc32(raw), 14);
  local.writeUInt32LE(data.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(file.length, 26);
  return Buffer.concat([local, file, data]);
}

describe("weather-forecast", () => {
  const point = { latitude: 47.857, longitude: 12.123 };
  const station = nearestStation(point.latitude, point.longitude).station.id;

  it("refuses points without a DWD station within 40 km before payment", () => {
    const s = createWeatherForecast();
    expect(s.validateInput!(s.inputSchema.parse({ latitude: 0, longitude: -140 }))).toMatch(/No DWD forecast station/);
    expect(s.validateInput!(s.inputSchema.parse({ place: "Nowhereville Xyz" }))).toMatch(/No DWD forecast station matches/);
    expect(s.validateInput!(s.inputSchema.parse({ place: "London" }))).toBeNull();
    // Either place or coordinates, never both or half.
    expect(s.inputSchema.safeParse({ place: "Wien", latitude: 48.2, longitude: 16.4 }).success).toBe(false);
    expect(s.inputSchema.safeParse({ latitude: 48.2 }).success).toBe(false);
    expect(s.inputSchema.safeParse({}).success).toBe(false);
    expect(s.inputSchema.safeParse({ place: "bad\u0007name" }).success).toBe(false);
    expect(s.validateInput!(s.inputSchema.parse(point))).toBeNull();
    expect(s.inputSchema.safeParse({ ...point, days: 11 }).success).toBe(false);
    expect(s.inputSchema.safeParse({ ...point, extra: 1 }).success).toBe(false);
  });

  it("requests only the station file (no coordinates) and returns at most the requested days from today on", async () => {
    const urls: URL[] = [];
    const fetchImpl = (async (url: RequestInfo | URL, init?: RequestInit) => {
      urls.push(new URL(String(url)));
      expect(init).toMatchObject({ method: "GET", redirect: "error", credentials: "omit" });
      return new Response(new Uint8Array(kmz(simulatedKml(station, "2026-12-02"))));
    }) as typeof fetch;
    const out = await forecastFor({ ...point, days: 2 }, "live", fetchImpl, new Date("2026-12-02T08:00:00Z"));
    expect(urls).toHaveLength(1);
    expect(urls[0]!.href).toBe(`${PLAN_SOURCES.weather}/${station}/kml/MOSMIX_L_LATEST_${station}.kmz`);
    expect(urls[0]!.search).toBe("");
    expect(out.simulated).toBe(false);
    expect(out.days.map(d => d.date)).toEqual(["2026-12-02", "2026-12-03"]);
    expect(out.days[0]!.summary.temperature_max_c).not.toBeNull();
    expect(out.attribution).toMatch(/Deutscher Wetterdienst/);
  });

  it("matches place names to DWD stations, folding umlauts and English names and preferring city stations", () => {
    expect(findPlace("München")!.station.name).toBe("MUENCHEN STADT");
    expect(findPlace("Munich")!.station.name).toBe("MUENCHEN STADT");
    expect(findPlace("Vienna")!.station.name).toBe("WIEN/CITY");
    expect(findPlace("zürich")!.station.name).toBe("ZUERICH");
    expect(findPlace("New York")!.station.name).toBe("NEW YORK");
    expect(findPlace("Chieming")!.alternatives).toEqual([]);
    expect(findPlace("x")).toBeNull();
  });

  it("returns a now block for the current hour", async () => {
    const fetchImpl = (async () => new Response(new Uint8Array(kmz(simulatedKml(station, "2026-12-02"))))) as typeof fetch;
    const out = await forecastFor({ ...point, days: 1 }, "live", fetchImpl, new Date("2026-12-02T10:20:00Z"));
    expect(out.now).toMatchObject({ time: "2026-12-02T10:00:00.000Z" });
    expect(out.now!.temperature_c).not.toBeNull();
    expect(out.match).toEqual({ by: "coordinates" });
  });

  it("sandbox never contacts the source", async () => {
    const fetchImpl = (async () => { throw new Error("no network in sandbox"); }) as typeof fetch;
    const out = await createWeatherForecast(fetchImpl).executeRemote!({ ...point, days: 1 }, "sandbox");
    expect(out.simulated).toBe(true);
    expect(out.days).toHaveLength(1);
  });

  it("rejects a forecast file for another station", async () => {
    const fetchImpl = (async () => new Response(new Uint8Array(kmz(simulatedKml("10865", "2026-12-02"))))) as typeof fetch;
    await expect(forecastFor({ ...point, days: 1 }, "live", fetchImpl, new Date("2026-12-02T08:00:00Z"))).rejects.toThrow(/another station/);
  });
});

describe("dns-check", () => {
  const base: DnsRaw = { a: ["192.0.2.1"], aaaa: ["2001:db8::1"], ns: ["a.ns.example", "b.ns.example"], mx: [{ exchange: "mx.example.net", priority: 10 }],
    txt: ["v=spf1 -all"], dmarc: ["v=DMARC1; p=reject; rua=mailto:r@example.com"], caa: [{ tag: "issue", value: "letsencrypt.org" }], nxdomain: false };
  const codes = (raw: DnsRaw) => assessDns("example.com", raw, false).findings.map(f => f.code);

  it("reports a well configured domain without problems", () => {
    const out = assessDns("example.com", base, false);
    expect(out.summary).toEqual({ problems: 0, warnings: 0, email_authentication: "configured" });
    expect(out.records.dmarc.policy).toBe("reject");
  });

  it("flags missing, duplicate and unsafe email records", () => {
    expect(codes({ ...base, txt: [], dmarc: [] })).toEqual(expect.arrayContaining(["spf_missing", "dmarc_missing"]));
    expect(codes({ ...base, txt: ["v=spf1 a -all", "v=spf1 mx ~all"] })).toContain("spf_multiple");
    expect(codes({ ...base, txt: ["v=spf1 +all"] })).toContain("spf_pass_all");
    expect(codes({ ...base, dmarc: ["v=DMARC1; p=none"] })).toEqual(expect.arrayContaining(["dmarc_monitor_only", "dmarc_no_reports"]));
    expect(codes({ ...base, aaaa: [], caa: [] })).toEqual(expect.arrayContaining(["no_ipv6", "no_caa"]));
    expect(codes({ ...base, mx: [] })).toContain("no_mx");
    expect(codes({ ...base, nxdomain: true })).toEqual(["nxdomain"]);
    expect(codes({ ...base, txt: null })).toContain("lookup_incomplete");
  });

  it("caps and sanitizes untrusted record values", () => {
    const long = "v=spf1 " + "include:x.example ".repeat(100) + "\u0007-all";
    const out = assessDns("example.com", { ...base, txt: [long], a: Array.from({ length: 50 }, (_, i) => `192.0.2.${i}`) }, false);
    expect(out.records.spf!.length).toBeLessThanOrEqual(300);
    expect(out.records.spf).not.toMatch(/[\u0000-\u001f]/);
    expect(out.records.a).toHaveLength(10);
  });

  it("queries only the domain and its _dmarc name; sandbox makes no DNS query", async () => {
    const asked: string[] = [];
    const rec = (name: string) => { asked.push(name); return name; };
    const resolver = {
      resolve4: async (n: string) => (rec(n), ["192.0.2.1"]), resolve6: async (n: string) => { rec(n); throw Object.assign(new Error("x"), { code: "ENODATA" }); },
      resolveNs: async (n: string) => (rec(n), ["a.ns.example", "b.ns.example"]), resolveMx: async (n: string) => (rec(n), [{ exchange: "mx.example.net", priority: 10 }]),
      resolveTxt: async (n: string) => (rec(n), n.startsWith("_dmarc.") ? [["v=DMARC1; p=quar", "antine"]] : [["v=spf1 ~all"]]), resolveCaa: async (n: string) => (rec(n), []),
    };
    const out = await checkDns({ domain: "example.com" }, "live", () => resolver as never);
    expect([...new Set(asked)].sort()).toEqual(["_dmarc.example.com", "example.com"]);
    expect(out.records.dmarc.policy).toBe("quarantine");
    expect(out.findings.map(f => f.code)).toContain("no_ipv6");
    const sandbox = await checkDns({ domain: "example.com" }, "sandbox", () => { throw new Error("no resolver in sandbox"); });
    expect(sandbox.simulated).toBe(true);
  });

  it("fails without charging a useless result when every lookup errors", async () => {
    const fail = async () => { throw Object.assign(new Error("x"), { code: "ETIMEOUT" }); };
    const resolver = { resolve4: fail, resolve6: fail, resolveNs: fail, resolveMx: fail, resolveTxt: fail, resolveCaa: fail };
    await expect(checkDns({ domain: "example.com" }, "live", () => resolver as never)).rejects.toThrow(/DNS lookups failed/);
  });

  it("rejects IP addresses and reduces URLs to the domain before payment", () => {
    expect(dnsCheck.inputSchema.safeParse({ domain: "192.168.0.1" }).success).toBe(false);
    expect(dnsCheck.inputSchema.parse({ domain: "https://www.Example.com/path" })).toEqual({ domain: "example.com" });
    expect(SIMULATED.nxdomain).toBe(false);
  });
});

describe("Bazaar discovery metadata", () => {
  it("every service has 1 to 5 short ASCII tags that the x402 SDK keeps", async () => {
    const { SERVICES } = await import("../src/services/index.js");
    const { bazaarTags, BAZAAR_SERVICE_NAME } = await import("../src/config/discoveryTags.js");
    expect(BAZAAR_SERVICE_NAME.length).toBeLessThanOrEqual(32);
    for (const s of SERVICES) {
      const tags = bazaarTags(s.id);
      expect(tags.length, s.id).toBeGreaterThan(0);
      expect(tags.length, s.id).toBeLessThanOrEqual(5);
      for (const t of tags) expect(t, s.id).toMatch(/^[\x20-\x7e]{1,32}$/);
      expect(new Set(tags.map(t => t.toLowerCase())).size, s.id).toBe(tags.length);
    }
  });
});

describe("new DataForSEO services (business profile, backlinks, lighthouse, youtube, AI mode)", async () => {
  const { fixture } = await import("./helpers.js");
  const { businessProfile } = await import("../src/services/businessProfile.js");
  const { backlinksSummary } = await import("../src/services/backlinksSummary.js");
  const { lighthouse } = await import("../src/services/lighthouse.js");
  const { youtubeSearch } = await import("../src/services/youtubeSearch.js");
  const { googleAiMode } = await import("../src/services/googleAiMode.js");
  const { SERVICE_CONFIG, FACILITATOR_FEE_USD } = await import("../src/config/services.js");

  it("are priced above worst-case cost plus fee and request no surcharged extras", () => {
    for (const s of [businessProfile, backlinksSummary, lighthouse, youtubeSearch, googleAiMode]) {
      const c = SERVICE_CONFIG[s.id]!;
      expect(Number(c.priceUsdc), s.id).toBeGreaterThan(c.worstCaseUsd + FACILITATOR_FEE_USD);
      expect(s.estimateCostUsd(s.inputSchema.parse(s.example) as never), s.id).toBeLessThanOrEqual(c.maxUpstreamCostUsd);
    }
    expect(Object.keys(backlinksSummary.buildRequest({ domain: "example.com" })[0] as object).sort()).toEqual(["include_subdomains", "target"]);
    expect(lighthouse.buildRequest(lighthouse.inputSchema.parse({ url: "example.com" }))[0]).toEqual({ url: "https://example.com/", for_mobile: true });
    expect(youtubeSearch.buildRequest(youtubeSearch.inputSchema.parse({ keyword: "a", location_code: 2276, language_code: "de" }))[0]).toMatchObject({ block_depth: 20 });
  });

  it("refuse internal targets and invalid locales before payment", () => {
    for (const url of ["http://127.0.0.1/", "http://localhost/", "https://u:p@example.com/", "file:///etc/passwd"]) expect(lighthouse.inputSchema.safeParse({ url }).success, url).toBe(false);
    expect(backlinksSummary.inputSchema.safeParse({ domain: "10.0.0.1" }).success).toBe(false);
    const yt = youtubeSearch.inputSchema.parse({ keyword: "a", location_code: 99999 });
    expect(youtubeSearch.validateInput!(yt)).not.toBeNull();
  });

  it("map the documented response shapes with caps and sanitizing", () => {
    const bp = businessProfile.mapResult(fixture("business-data-my-business-info.json").tasks[0], businessProfile.inputSchema.parse(businessProfile.example));
    expect(bp.found).toBe(true);
    expect(bp.profile!.rating).toBeGreaterThan(0);
    expect(Object.keys(bp.profile!.opening_hours)).toHaveLength(7);
    const none = businessProfile.mapResult({ result: [{ items: [] }] } as never, businessProfile.inputSchema.parse(businessProfile.example));
    expect(none).toMatchObject({ found: false, profile: null, findings: [{ code: "not_found" }] });
    const bl = backlinksSummary.mapResult(fixture("backlinks-summary.json").tasks[0], { domain: "example.com" });
    expect(bl.referring_domains).toBeGreaterThan(0);
    expect(bl.top_referring_tlds.length).toBeLessThanOrEqual(5);
    const lh = lighthouse.mapResult(fixture("lighthouse-live.json").tasks[0], { url: "https://example.com/", device: "mobile" });
    expect(lh.scores.performance).toBeGreaterThanOrEqual(0);
    expect(lh.metrics.largest_contentful_paint!.unit).toBe("millisecond");
    expect(lh.opportunities.length).toBeLessThanOrEqual(8);
    const yv = youtubeSearch.mapResult(fixture("serp-youtube-organic.json").tasks[0], youtubeSearch.inputSchema.parse(youtubeSearch.example));
    expect(yv.videos.length).toBeGreaterThan(0);
    expect(yv.videos[0]!.url).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=/);
    const ai = googleAiMode.mapResult(fixture("serp-google-ai-mode.json").tasks[0], googleAiMode.inputSchema.parse(googleAiMode.example));
    expect(ai.answered).toBe(true);
    expect(ai.answer!.length).toBeLessThanOrEqual(4000);
    expect(ai.answer).not.toMatch(/\[Highlight/);
    expect(new Set(ai.sources.map(x => x.url)).size).toBe(ai.sources.length);
  });
});

describe("public holidays, ECB exchange rates, EU VAT check", async () => {
  const { listHolidays, publicHolidays } = await import("../src/services/publicHolidays.js");
  const { convert, parseEcb, SIMULATED_ECB, createExchangeRates } = await import("../src/services/exchangeRates.js");
  const { createVatCheck, mapVies, vatCheck } = await import("../src/services/vatCheck.js");
  const { FREE_SOURCES } = await import("../src/config/services.js");

  it("lists the Bavarian holidays of a year with weekday and next date", () => {
    const out = listHolidays({ region: "DE-BY", year: 2027, language: "de" }, "2027-05-01");
    expect(out.holidays.map((h) => h.date)).toContain("2027-12-25");
    expect(out.holidays.find((h) => h.date === "2027-01-06")).toBeTruthy(); // Heilige Drei Koenige (Bavaria)
    expect(out.next).toBe(out.holidays.find((h) => h.upcoming)!.date);
    expect(publicHolidays.inputSchema.safeParse({ region: "none" }).success).toBe(false);
    expect(publicHolidays.inputSchema.safeParse({ region: "DE-XX" }).success).toBe(false);
  });

  it("calculates ECB cross rates via EUR and reports unknown currencies", () => {
    const ecb = parseEcb(SIMULATED_ECB);
    const out = convert({ base: "USD", symbols: ["EUR", "CHF", "XXX"], amount: 10 }, ecb, false);
    expect(out.rates.EUR).toBeCloseTo(1 / 1.0812, 6);
    expect(out.rates.CHF).toBeCloseTo(0.9387 / 1.0812, 6);
    expect(out.missing).toEqual(["XXX"]);
    expect(out.converted!.EUR).toBeCloseTo(10 / 1.0812, 4);
    expect(() => parseEcb("<html>error</html>")).toThrow();
  });

  it("fetches only the fixed ECB and VIES URLs; sandbox makes no request", async () => {
    const urls: string[] = [];
    const fetchImpl = (async (url: RequestInfo | URL, init?: RequestInit) => {
      urls.push(String(url));
      expect(init).toMatchObject({ method: "GET", redirect: "error", credentials: "omit" });
      return String(url).startsWith(FREE_SOURCES.ecbDaily) ? new Response(SIMULATED_ECB) : new Response(JSON.stringify({ isValid: false, requestDate: "2026-12-01", name: "---", address: "---" }));
    }) as typeof fetch;
    await createExchangeRates(fetchImpl).executeRemote!({ base: "EUR" } as never, "live");
    const v = await createVatCheck(fetchImpl).executeRemote!(vatCheck.inputSchema.parse({ vat_number: "de 314.196.886" }), "live");
    expect(urls).toEqual([FREE_SOURCES.ecbDaily, `${FREE_SOURCES.vies}/DE/vat/314196886`]);
    expect(v).toMatchObject({ valid: false, name: null, address: null });
    const none = (async () => { throw new Error("no network in sandbox"); }) as typeof fetch;
    expect((await createVatCheck(none).executeRemote!({ vat_number: "DE314196886" }, "sandbox")).simulated).toBe(true);
    expect((await createExchangeRates(none).executeRemote!({ base: "EUR" } as never, "sandbox")).simulated).toBe(true);
  });

  it("validates VAT numbers before payment and does not deliver a result when VIES is down", () => {
    expect(vatCheck.inputSchema.parse({ vat_number: "GR123456789" }).vat_number).toBe("EL123456789");
    for (const bad of ["US123456789", "DE", "DE1234567890123456", "../etc"]) expect(vatCheck.inputSchema.safeParse({ vat_number: bad }).success, bad).toBe(false);
    expect(() => mapVies({ userError: "MS_UNAVAILABLE" }, { vat_number: "DE314196886" }, false)).toThrow(/VIES unavailable/);
  });
});

describe("KI-Check landing page", async () => {
  const { buildTestApp } = await import("./helpers.js");
  const { routedUpstream, start } = await import("./x402helpers.js");
  const { readFileSync } = await import("node:fs");

  it("serves DE and EN with a strict CSP, no inline code, both free samples and links from the home pages and sitemap", async () => {
    const { app } = buildTestApp({ fetchImpl: routedUpstream([]).impl, env: { FREE_SAMPLE_DAILY_LIMIT: "5" } });
    const base = await start(app);
    for (const path of ["/de/ki-check", "/ai-check"]) {
      const res = await fetch(base + path);
      expect(res.status, path).toBe(200);
      const csp = res.headers.get("content-security-policy") ?? "";
      expect(csp).toContain("script-src 'self'");
      expect(csp).not.toMatch(/unsafe-inline|unsafe-eval/);
      const html = await res.text();
      expect(html).not.toMatch(/\{\{[A-Z_0-9]+\}\}/);
      expect(html).not.toMatch(/<script(?![^>]*src="\/(kicheck|aff|nav)\.js")|\son[a-z]+=|style=/);
      expect(html).toContain('id="check"');
    }
    expect(await (await fetch(base + "/de/")).text()).toContain('href="/de/ki-check"');
    expect(await (await fetch(base + "/")).text()).toContain('href="/ai-check"');
    const sitemap = await (await fetch(base + "/sitemap.xml")).text();
    expect(sitemap).toContain("/de/ki-check");
    expect(sitemap).toContain("/ai-check");
    const catalog = await (await fetch(base + "/api/v1/services")).json();
    expect(catalog.free_sample.per_service_eligible).toEqual(expect.arrayContaining(["google-ai-mode", "business-profile", "chatgpt-answer"]));
  });

  it("the page script only calls the two services (free sample, or the service route with a license key) and never inserts HTML", () => {
    const js = readFileSync(new URL("../public/kicheck.js", import.meta.url), "utf8");
    expect(js).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/);
    expect([...js.matchAll(/sample\("([a-z-]+)"/g)].map((m) => m[1]).sort()).toEqual(["business-profile", "chatgpt-answer", "google-ai-mode"]);
    expect(js.match(/fetch\(/g)).toHaveLength(1);
    expect(js).toContain('key ? "/api/v1/" + id : "/api/v1/free-sample/" + id');
  });

  it("the AI check offers exactly the countries and languages the server accepts for both services", () => {
    const js = readFileSync(new URL("../public/kicheck.js", import.meta.url), "utf8");
    const list = /var COUNTRIES = "([^"]+)"/.exec(js)?.[1] ?? "";
    const rows = list.split(",").map((r) => r.split(":"));
    expect(rows.map((r) => Number(r[0])).sort()).toEqual([...locales.countries].sort());
    expect(new Set(rows.map((r) => r[1])).size).toBe(rows.length);
    for (const [code, iso, langs] of rows) {
      expect(iso).toMatch(/^[A-Z]{2}$/);
      // Every offered language, plus the fallbacks the page adds (en, de), passes the server's SERP locale check.
      for (const lang of [...langs!.split(" "), "en", "de"]) expect(checkLocale("serp", Number(code), lang)).toBeNull();
    }
  });
});

describe("chatgpt-answer", async () => {
  const { chatgptAnswer, mapChatgpt } = await import("../src/services/chatgptAnswer.js");
  const { readFileSync: read } = await import("node:fs");
  const load = (n: string) => JSON.parse(read(new URL(`./fixtures/${n}`, import.meta.url), "utf8"));
  const parse = (v: unknown) => chatgptAnswer.inputSchema.safeParse(v);

  it("maps the answer, cited sources without ChatGPT's tracking parameter, named businesses and brands", () => {
    const out = chatgptAnswer.mapResult(load("ai-chatgpt-llm-scraper.json").tasks[0], chatgptAnswer.inputSchema.parse(chatgptAnswer.example));
    expect(out.answered).toBe(true);
    expect(out.answer!.length).toBeLessThanOrEqual(4000);
    expect(out.sources.length).toBeGreaterThan(0);
    expect(out.sources.every((s) => !s.url!.includes("utm_source=chatgpt.com"))).toBe(true);
    expect(new Set(out.sources.map((s) => s.url)).size).toBe(out.sources.length);
    expect(out.cited_domains).toContain("www.nobel.mpg.de");
    expect(out.searched_domains.length).toBeGreaterThan(0);
    expect(out.local_businesses[0]).toMatchObject({ position: 1, name: "Example Bakery", domain: "example.com", url: "https://example.com/", rating: 4.6, reviews: 120 });
    expect(out.brand_mentions[0]).toMatchObject({ name: "Example Bakery", domains: ["example.com"] });
  });

  it("handles an empty answer and truncates long ones", () => {
    const i = chatgptAnswer.inputSchema.parse(chatgptAnswer.example);
    const empty = mapChatgpt({}, i);
    expect(empty).toMatchObject({ answered: false, answer: null, sources: [], local_businesses: [], brand_mentions: [] });
    const long = mapChatgpt({ markdown: "x".repeat(5000) }, i);
    expect(long.answer!.length).toBe(4000);
    expect(long.answer_truncated).toBe(true);
  });

  it("always asks with web search and encodes '+' (DataForSEO URL-decodes the prompt)", () => {
    const [task] = chatgptAnswer.buildRequest(chatgptAnswer.inputSchema.parse({ prompt: "C++ courses in Berlin?", location_code: 2276, language_code: "de" })) as Record<string, unknown>[];
    expect(task).toEqual({ keyword: "C%2B%2B courses in Berlin?", location_code: 2276, language_code: "de", force_web_search: true });
  });

  it("refuses unsafe or oversized prompts and unsupported countries before payment", () => {
    expect(parse({ prompt: "Welche Bäckerei in Rosenheim empfiehlst du?" }).success).toBe(true);
    for (const prompt of ["", "ab", "x".repeat(201), "100% best <script>", "a\u0000b", "{{x}}"]) expect(parse({ prompt }).success, prompt).toBe(false);
    expect(parse({ prompt: "ok prompt", extra: 1 }).success).toBe(false);
    expect(chatgptAnswer.validateInput!(chatgptAnswer.inputSchema.parse({ prompt: "test prompt", location_code: 2276, language_code: "de" }))).toBeNull();
    // Taiwan: a Google SERP country that the ChatGPT scraper does not cover.
    expect(checkLocale("chatgpt", 2158, "en")).toMatch(/not supported/);
    expect(checkLocale("chatgpt", 2276, "xx")).toMatch(/not supported/);
    expect(locales.chatgpt_countries.length).toBeGreaterThan(150);
  });

  it("the AI check counts a business as named by ChatGPT only on a real match, never on a generic name", () => {
    const js = read(new URL("../public/kicheck.js", import.meta.url), "utf8");
    const grab = (n: string) => new RegExp(`function ${n}\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}`).exec(js)![0];
    const sameBusiness = new Function(`${grab("fold")}${grab("words")}${grab("sameBusiness")}; return sameBusiness;`)() as (n: string, b: string, p: string, q: string) => boolean;
    const q = "bäckerei rosenheim";
    expect(sameBusiness("Bäckerei Bauer", "Bäckerei Bauer Rosenheim", "", q)).toBe(true);
    expect(sameBusiness("Wolter Brot- & Feinbäckerei", "Wolter Rosenheim", "Wolter Brot- & Feinbäckerei", q)).toBe(true);
    expect(sameBusiness("Bäckerei", "Bäckerei Huber Rosenheim", "", q)).toBe(false);
    expect(sameBusiness("Bäckerei - Konditorei", "Bäckerei Huber Rosenheim", "", q)).toBe(false);
    expect(sameBusiness("Bäckerei Rosenheim", "Bäckerei Huber Rosenheim", "Bäckerei Rosenheim", q)).toBe(false);
    expect(sameBusiness("Café Huber", "Bäckerei Bauer Rosenheim", "Bäckerei Bauer", q)).toBe(false);
    expect(sameBusiness("Johanna's Café", "Anna Rosenheim", "Anna", "cafe rosenheim")).toBe(false);
  });

  it("shows ChatGPT's Markdown as clean text: no images, URLs, escapes or run-together citation links", () => {
    const js = read(new URL("../public/kicheck.js", import.meta.url), "utf8");
    const md = new RegExp("function mdToText\\(md\\) \\{[\\s\\S]*?\\n  \\}").exec(js)![0];
    const mdToText = new Function(`${md}; return mdToText;`)() as (s: string) => string;
    const out = mdToText("**1\\. Bauer** \\(seit 1900)\\: gut ![img [x]](https://i.example/a.png) [Website](https://bauer.example/?utm_source=chatgpt.com)[www.nobel.mpg.de](https://www.nobel.mpg.de/x)[uzh.ch](https://uzh.ch/y) https://raw.example/z\n|a|b|\n|---|---|");
    expect(out).toContain("1. Bauer (seit 1900): gut");
    expect(out).toContain("Website");
    expect(out).not.toMatch(/https?:|\\|nobel|uzh|img|---/);
  });

  it("slow upstream timeouts stay below the proxy limit, so a paid call is never cut off by Caddy first", async () => {
    const { SERVICE_CONFIG } = await import("../src/config/services.js");
    const caddy = read(new URL("../Caddyfile", import.meta.url), "utf8");
    const proxy = Number(/response_header_timeout (\d+)s/.exec(caddy)![1]) * 1000;
    expect(SERVICE_CONFIG["chatgpt-answer"]!.upstreamTimeoutMs).toBe(180_000);
    for (const c of Object.values(SERVICE_CONFIG)) expect((c.upstreamTimeoutMs ?? 120_000) + 20_000, c.id).toBeLessThanOrEqual(proxy);
  });

  it("the AI check skips ChatGPT exactly for its countries the ChatGPT lookup does not cover", () => {
    const js = read(new URL("../public/kicheck.js", import.meta.url), "utf8");
    const page = (/var COUNTRIES = "([^"]+)"/.exec(js)?.[1] ?? "").split(",").map((r) => r.split(":"));
    const skipped = JSON.parse(/var NO_CHATGPT = (\[[^\]]*\])/.exec(js)?.[1] ?? "null") as string[];
    expect(skipped.sort()).toEqual(page.map((r) => r[0]!).filter((c) => !locales.chatgpt_countries.includes(Number(c))).sort());
    for (const [code, , langs] of page) {
      if (skipped.includes(code!)) continue;
      for (const lang of [...langs!.split(" "), "en", "de"]) expect(checkLocale("chatgpt", Number(code), lang), `${code} ${lang}`).toBeNull();
    }
    // ChatGPT is asked with sample("chatgpt-answer", { prompt: ... }) and its text is only ever set with textContent.
    expect(js).toContain('sample("chatgpt-answer", { prompt: question');
    expect(js).not.toMatch(/innerHTML|insertAdjacentHTML|outerHTML/);
  });
});
