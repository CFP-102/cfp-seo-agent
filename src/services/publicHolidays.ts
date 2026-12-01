import { z } from "zod";
import { serviceConfig } from "../config/services.js";
import { berlinToday } from "./dates.js";
import { HOLIDAY_COVERAGE, HOLIDAY_REGIONS, holidays } from "./holidays.js";
import type { ServiceDefinition } from "./types.js";

/** Public holidays for one German state, Austria or Switzerland and one year. Pure calculation on our server. */
const cfg = serviceConfig("public-holidays");
const REGIONS = HOLIDAY_REGIONS.filter((r) => r !== "none") as Exclude<(typeof HOLIDAY_REGIONS)[number], "none">[];
const inputSchema = z.strictObject({
  region: z.enum(REGIONS as [string, ...string[]]).describe("DE-BY, DE-BW, DE-BE, DE-BB, DE-HB, DE-HH, DE-HE, DE-MV, DE-NI, DE-NW, DE-RP, DE-SL, DE-SN, DE-ST, DE-SH, DE-TH (German states), AT or CH."),
  year: z.number().int().min(2000).max(2100).optional().describe("Year, default the current year."),
  language: z.enum(["de", "en"]).default("en").describe("Language of the holiday names, de or en. Default en."),
});
type Input = z.output<typeof inputSchema>;

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
export function listHolidays(i: Input, today: string = berlinToday()) {
  const year = i.year ?? Number(today.slice(0, 4));
  const list = [...holidays(i.region as never, year, i.language)].sort(([a], [b]) => a.localeCompare(b))
    .map(([date, name]) => ({ date, name, weekday: WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]!, upcoming: date >= today }));
  return { region: i.region, year, language: i.language, count: list.length, holidays: list, next: list.find((h) => h.upcoming)?.date ?? null, coverage: HOLIDAY_COVERAGE[i.language] };
}

export const publicHolidays: ServiceDefinition<Input, ReturnType<typeof listHolidays>> = {
  id: cfg.id, name: cfg.name, route: cfg.route, priceUsdc: cfg.priceUsdc, enabled: cfg.enabled,
  cacheTtlSeconds: cfg.cacheTtlSeconds, limits: { maxInputs: cfg.maxInputs, maxResults: cfg.maxResults },
  upstream: { endpoint: cfg.dataforseoEndpoint, maxCostUsd: cfg.maxUpstreamCostUsd },
  summary: "Public holidays of one German state (all 16), Austria or Switzerland for one year: date, name (German or English), weekday and the next upcoming holiday. Calculated on our server, no external source.",
  notice: "No municipal or cantonal special days and no school holidays.",
  inputSchema, estimateCostUsd: () => 0, buildRequest: (i) => [i],
  mapResult: (_task, i) => listHolidays(i, "2026-12-01"), executeLocal: (i) => listHolidays(i),
  example: { region: "DE-BY", year: 2027, language: "en" },
  outputExample: listHolidays({ region: "DE-BY", year: 2027, language: "en" }, "2026-12-01"),
};
