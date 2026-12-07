import { z } from "zod";
import { CENSUS_SOURCES, US_BUSINESS_TYPES, serviceConfig } from "../config/services.js";
import { DataForSeoError } from "../dataforseo/client.js";
import { arr, obj } from "./common.js";
import { getBytes } from "./shootLocationCheck.js";
import type { ServiceDefinition } from "./types.js";

/**
 * US local market size for one ZIP code and business type, from the US Census Bureau (public domain):
 * County Business Patterns (establishments by NAICS for the ZIP) and the American Community Survey 5-year
 * (population, households, median household income for the ZIP code tabulation area). Three GETs after payment.
 */
const cfg = serviceConfig("us-market-size");
const TYPES = Object.keys(US_BUSINESS_TYPES) as [string, ...string[]];
const inputSchema = z.strictObject({
  zip: z.string().trim().regex(/^\d{5}$/, "zip must be a 5-digit US ZIP code, e.g. 10001").describe("5-digit US ZIP code, e.g. 10001."),
  business_type: z.enum(TYPES).describe(`Kind of business: ${TYPES.join(", ")}.`),
});
type Input = z.output<typeof inputSchema>;

/** Census API answers are tables: first row = header. Missing data comes back as HTTP 204 (empty). */
export interface UsMarketRaw { type: string[][] | null; total: string[][] | null; acs: string[][] | null }

const cell = (t: string[][] | null, col: string): number | null => {
  if (!t || t.length < 2) return null;
  const idx = t[0]!.indexOf(col);
  const v = idx >= 0 ? Number(t[1]![idx]) : NaN;
  // ACS uses large negative sentinels (e.g. -666666666) for "not available".
  return Number.isFinite(v) && v >= 0 ? v : null;
};

export function mapUsMarket(raw: UsMarketRaw, i: Input, simulated: boolean) {
  const t = US_BUSINESS_TYPES[i.business_type]!;
  const est = raw.type === null ? 0 : cell(raw.type, "ESTAB");
  const all = cell(raw.total, "ESTAB");
  const pop = cell(raw.acs, "B01003_001E");
  const households = cell(raw.acs, "B11001_001E");
  const income = cell(raw.acs, "B19013_001E");
  return {
    simulated,
    zip: i.zip,
    business_type: i.business_type,
    naics: { code: t.naics, label: t.label },
    establishments: est,
    all_establishments: all,
    population: pop,
    households,
    median_household_income_usd: income,
    residents_per_business: est && pop ? Math.round(pop / est) : null,
    share_of_local_businesses_pct: est !== null && all ? Math.round((est / all) * 1000) / 10 : null,
    data_years: { businesses: CENSUS_SOURCES.cbpYear, population: `${CENSUS_SOURCES.acsYear} (5-year estimate)` },
    source: "U.S. Census Bureau: County Business Patterns (ZIP code level) and American Community Survey 5-year estimates. This product uses the Census Bureau Data API but is not endorsed or certified by the Census Bureau.",
    note: "Counts establishments with paid employees at their ZIP code (one-person businesses without staff are not included). Population is for the ZIP code tabulation area, which can differ slightly from the postal ZIP. Figures are several years old: use them for orientation, not as a live count.",
  };
}

export const SIMULATED_US_MARKET: UsMarketRaw = {
  type: [["ESTAB", "NAICS2017", "zip code"], ["14", "621210", "10001"]],
  total: [["ESTAB", "NAICS2017", "zip code"], ["5200", "00", "10001"]],
  acs: [["B01003_001E", "B11001_001E", "B19013_001E", "zip code tabulation area"], ["27000", "14500", "101000", "10001"]],
};

async function table(url: URL, fetchImpl: typeof fetch): Promise<string[][] | null> {
  try {
    const t = JSON.parse((await getBytes(url, "application/json", fetchImpl)).toString("utf8"));
    return Array.isArray(t) && t.every(Array.isArray) ? (t as unknown[][]).map((r) => r.map((c) => String(c ?? ""))) : null;
  } catch (e) {
    // 204 = no rows for this ZIP/NAICS (a real zero), everything else is an outage. Never put the URL (contains the key) in errors.
    if (e instanceof DataForSeoError && e.code === "http_204") return null;
    if (e instanceof DataForSeoError) throw new DataForSeoError("Census API unavailable", "upstream_unavailable");
    throw new DataForSeoError("Invalid Census response", "bad_response");
  }
}

export function createUsMarketSize(fetchImpl: typeof fetch = fetch, apiKey: () => string | undefined = () => process.env.CENSUS_API_KEY): ServiceDefinition<Input, ReturnType<typeof mapUsMarket>> {
  return {
    id: cfg.id, name: cfg.name, route: cfg.route, priceUsdc: cfg.priceUsdc, enabled: cfg.enabled,
    cacheTtlSeconds: cfg.cacheTtlSeconds, limits: { maxInputs: cfg.maxInputs, maxResults: cfg.maxResults },
    upstream: { endpoint: cfg.dataforseoEndpoint, maxCostUsd: cfg.maxUpstreamCostUsd },
    summary: "US local market size for a ZIP code: how many businesses of a type (dentists, plumbers, restaurants, salons …) are there, how many residents, households and what median household income – plus residents per business as a simple competition measure. US Census Bureau data.",
    notice: "Official statistics, several years old; establishments with paid employees only. Sandbox results are simulated.",
    inputSchema, estimateCostUsd: () => 0, buildRequest: (i) => [i],
    mapResult: (task, i) => mapUsMarket(obj(arr(task.result)[0]) as unknown as UsMarketRaw, i, true),
    executeRemote: async (i, mode) => {
      if (mode === "sandbox") return mapUsMarket(SIMULATED_US_MARKET, i, true);
      const key = apiKey();
      if (!key) throw new DataForSeoError("Census API key missing", "not_configured");
      const naics = US_BUSINESS_TYPES[i.business_type]!.naics;
      const cbp = (code: string) => {
        const u = new URL(`${CENSUS_SOURCES.base}/${CENSUS_SOURCES.cbpYear}/cbp`);
        u.searchParams.set("get", "ESTAB");
        u.searchParams.set("for", `zip code:${i.zip}`);
        u.searchParams.set("NAICS2017", code);
        u.searchParams.set("key", key);
        return u;
      };
      const acs = new URL(`${CENSUS_SOURCES.base}/${CENSUS_SOURCES.acsYear}/acs/acs5`);
      acs.searchParams.set("get", "B01003_001E,B11001_001E,B19013_001E");
      acs.searchParams.set("for", `zip code tabulation area:${i.zip}`);
      acs.searchParams.set("key", key);
      const [type, total, acsT] = await Promise.all([table(cbp(naics), fetchImpl), table(cbp("00"), fetchImpl), table(acs, fetchImpl)]);
      return mapUsMarket({ type, total, acs: acsT }, i, false);
    },
    example: { zip: "10001", business_type: "dentist" },
    outputExample: mapUsMarket(SIMULATED_US_MARKET, { zip: "10001", business_type: "dentist" }, true),
  };
}
export const usMarketSize = createUsMarketSize();
