import { describe, expect, it } from "vitest";
import { createDomainProfile, mapDomainProfile, websiteVariants } from "../src/services/domainProfile.js";
import { createUsMarketSize, mapUsMarket } from "../src/services/usMarketSize.js";

const res = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("domain-profile", () => {
  it("warns when the domain expires within 45 days, flags missing Wikidata/archive entries", () => {
    const now = new Date("2026-12-02T00:00:00Z");
    const out = mapDomainProfile({
      rdap: { events: [{ eventAction: "registration", eventDate: "2020-01-01T00:00:00Z" }, { eventAction: "expiration", eventDate: "2026-12-20T00:00:00Z" }] },
      wayback: { archived_snapshots: {} },
      wikidata: { results: { bindings: [] } },
    }, { domain: "example.com" }, false, now);
    expect(out.registration?.days_until_expiry).toBe(18);
    expect(out.findings).toEqual(["domain_expires_soon", "not_in_wikidata", "not_in_web_archive"]);
  });

  it("registries without RDAP (e.g. .de) are reported, not treated as an error", () => {
    const out = mapDomainProfile({ rdap: "no_rdap", wayback: null, wikidata: null }, { domain: "example.de" }, false);
    expect(out.registration).toBeNull();
    expect(out.findings).toContain("registry_has_no_rdap");
  });

  it("only exact official-website variants go into the Wikidata query", () => {
    expect(websiteVariants("example.com")).toEqual([
      "https://example.com", "https://example.com/", "https://www.example.com", "https://www.example.com/",
      "http://example.com", "http://example.com/", "http://www.example.com", "http://www.example.com/",
    ]);
  });

  it("live: fails (refundable) only if all three sources are down; never follows redirects", async () => {
    const seen: RequestInit[] = [];
    const svc = createDomainProfile((async (_u: unknown, init?: RequestInit) => { seen.push(init!); return res(503); }) as typeof fetch);
    await expect(svc.executeRemote!({ domain: "example.com" }, "live")).rejects.toThrow(/unavailable/);
    expect(seen.length).toBeGreaterThan(0);
    for (const s of seen) expect(s.redirect).toBe("error");
  });
});

describe("us-market-size", () => {
  it("maps Census tables; ACS sentinels become null; 204 (no rows) means zero businesses", () => {
    const out = mapUsMarket({
      type: null,
      total: [["ESTAB", "NAICS2017", "zip code"], ["800", "00", "59001"]],
      acs: [["B01003_001E", "B11001_001E", "B19013_001E", "zip code tabulation area"], ["4000", "1700", "-666666666", "59001"]],
    }, { zip: "59001", business_type: "dentist" }, false);
    expect(out).toMatchObject({ establishments: 0, all_establishments: 800, population: 4000, median_household_income_usd: null, residents_per_business: null, share_of_local_businesses_pct: 0 });
  });

  it("computes residents per business", () => {
    const out = mapUsMarket({
      type: [["ESTAB", "NAICS2017", "zip code"], ["10", "621210", "10001"]],
      total: [["ESTAB", "NAICS2017", "zip code"], ["5000", "00", "10001"]],
      acs: [["B01003_001E", "B11001_001E", "B19013_001E", "zip code tabulation area"], ["25000", "12000", "90000", "10001"]],
    }, { zip: "10001", business_type: "dentist" }, false);
    expect(out.residents_per_business).toBe(2500);
    expect(out.share_of_local_businesses_pct).toBe(0.2);
  });

  it("rejects bad input before payment: non-US ZIP or unknown business type", () => {
    const svc = createUsMarketSize();
    expect(svc.inputSchema.safeParse({ zip: "8000", business_type: "dentist" }).success).toBe(false);
    expect(svc.inputSchema.safeParse({ zip: "10001", business_type: "astronaut" }).success).toBe(false);
  });

  it("live without key: refused without any request; the key never appears in errors", async () => {
    let calls = 0;
    const none = createUsMarketSize((async () => { calls++; return res(200, []); }) as typeof fetch, () => undefined);
    await expect(none.executeRemote!({ zip: "10001", business_type: "dentist" }, "live")).rejects.toThrow(/key missing/);
    expect(calls).toBe(0);
    const urls: string[] = [];
    const down = createUsMarketSize((async (u: unknown) => { urls.push(String(u)); return res(500); }) as typeof fetch, () => "SECRETKEY123");
    const err = await down.executeRemote!({ zip: "10001", business_type: "dentist" }, "live").catch((e: Error) => e);
    expect(String((err as Error).message)).not.toContain("SECRETKEY123");
    expect(urls.every((u) => u.startsWith("https://api.census.gov/data/"))).toBe(true);
  });
});
