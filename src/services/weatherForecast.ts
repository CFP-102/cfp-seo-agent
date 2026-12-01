import { z } from "zod";
import { PLAN_LIMITS as cap, serviceConfig } from "../config/services.js";
import { DataForSeoError } from "../dataforseo/client.js";
import { arr, obj, str } from "./common.js";
import { berlinToday } from "./dates.js";
import { compactExample } from "./exampleCompact.js";
import { allStations, getBytes, mapWeather, nearestStation, parseMosmix, simulatedKml, stationById, unzipKmz, weatherUrl, type Forecast, type Station } from "./shootLocationCheck.js";
import type { ServiceDefinition } from "./types.js";

/**
 * Weather forecast from the official DWD MOSMIX open data (about 5,600 stations worldwide, densest in Europe):
 * a "now" block for the current hour plus one summary per day for 1 to 10 days.
 * The caller gives coordinates or a place name; a place name is matched against DWD station names before payment.
 * One free public GET after payment; only a station id is put in the path, so no coordinates leave our server.
 */
const cfg = serviceConfig("weather-forecast");
const MAX_DAYS = cap.forecastDays + 1;
const PLACE_MAX = 60;
const inputSchema = z.strictObject({
  place: z.string().trim().min(2).max(PLACE_MAX).regex(/^[^\x00-\x1f\x7f]+$/u, "Control characters are not allowed").optional()
    .describe("City or place name, e.g. Munich, Wien, London, New York. Matched against official DWD station names (cities and airports). Use latitude/longitude instead for small towns."),
  latitude: z.number().min(-90).max(90).optional().describe("Decimal degrees. Give latitude and longitude, or place."),
  longitude: z.number().min(-180).max(180).optional().describe("Decimal degrees."),
  days: z.number().int().min(1).max(MAX_DAYS).default(3).describe(`Number of days starting today, 1 to ${MAX_DAYS}. Default 3.`),
}).refine(i => (i.place !== undefined) !== (i.latitude !== undefined || i.longitude !== undefined), "Send either place or latitude and longitude, not both")
  .refine(i => (i.latitude === undefined) === (i.longitude === undefined), "latitude and longitude belong together");
type Input = z.output<typeof inputSchema>;

/** Uppercase ASCII fold used by DWD station names: Muenchen, Zuerich, Koeln. */
export const foldPlace = (s: string) => s.replace(/[äÄ]/g, "ae").replace(/[öÖ]/g, "oe").replace(/[üÜ]/g, "ue").replace(/ß/g, "ss")
  .normalize("NFKD").replace(/\p{M}/gu, "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
const ALIASES: Record<string, string> = { MUNICH: "MUENCHEN", VIENNA: "WIEN", COLOGNE: "KOELN", ZURICH: "ZUERICH", NUREMBERG: "NUERNBERG", GENEVA: "GENEVE", PRAGUE: "PRAHA", ROME: "ROMA", MILAN: "MILANO", LISBON: "LISBOA", WARSAW: "WARSZAWA", COPENHAGEN: "KOBENHAVN" };

const CITY = / (STADT|CITY|INNENSTADT|TOWN|VILLE)( |$)/;
const AIRPORT = / (FL|AIRPORT|INTL|INTERNATIONAL|AEROPORT|FLUGHAFEN)( |$)/;

/** Best station for a place name: exact name, then name starting with the word, then whole-word match; ties go to city stations, then the shorter name. */
export function findPlace(place: string): { station: Station; alternatives: string[] } | null {
  let q = foldPlace(place);
  q = ALIASES[q] ?? q;
  if (q.length < 2) return null;
  const word = new RegExp(`(^| )${q.replace(/ /g, " ")}( |$)`);
  const ranked = allStations().map(s => {
    const n = foldPlace(s.name);
    const base = n === q ? 0 : n.startsWith(q + " ") ? 1 : word.test(n) ? 2 : 9;
    // Same match quality: city-centre stations before airports.
    const rank = base === 9 ? 99 : base * 10 + (CITY.test(n) ? 0 : AIRPORT.test(n) ? 5 : 2);
    return { s, n, rank };
  }).filter(x => x.rank < 90).sort((a, b) => a.rank - b.rank || a.n.length - b.n.length || a.s.id.localeCompare(b.s.id));
  if (!ranked.length) return null;
  const names = [...new Set(ranked.map(x => x.s.name))];
  return { station: ranked[0]!.s, alternatives: names.filter(n => n !== ranked[0]!.s.name).slice(0, 3) };
}

const berlinDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" });
const haversineKm = (aLat: number, aLon: number, bLat: number, bLon: number) => {
  const r = Math.PI / 180, h = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLon - aLon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const r1 = (n: number | null | undefined) => (n === null || n === undefined ? null : Math.round(n * 10) / 10);

/** Station for the input, or a reason why there is none (checked before payment). */
export function resolveStation(i: Input): { station: Station; distanceKm: number; match: { by: "place" | "coordinates"; query?: string; alternatives?: string[] } } | { error: string } {
  if (i.place !== undefined) {
    const hit = findPlace(i.place);
    if (!hit) return { error: `No DWD forecast station matches "${i.place}". Send latitude and longitude instead.` };
    return { station: hit.station, distanceKm: 0, match: { by: "place", query: i.place, alternatives: hit.alternatives } };
  }
  const { station, distanceKm } = nearestStation(i.latitude!, i.longitude!);
  if (distanceKm > cap.maxStationKm) return { error: `No DWD forecast station within ${cap.maxStationKm} km of this point.` };
  return { station, distanceKm, match: { by: "coordinates" } };
}

const ATTRIBUTION = "Quelle: Deutscher Wetterdienst (DWD), MOSMIX forecast, CC BY 4.0. Converted to common units and reduced to hourly and daily figures.";

/** Forecast for the hour closest to `now` (MOSMIX is a forecast; this is not a measurement). */
function nowBlock(forecast: Forecast, now: Date) {
  let best = 0, bestDiff = Infinity;
  forecast.steps.forEach((s, k) => { const d = Math.abs(Date.parse(s) - now.getTime()); if (d < bestDiff) { best = k; bestDiff = d; } });
  if (bestDiff > 3 * 3600000) return null;
  const v = (el: keyof Forecast["series"]) => forecast.series[el][best] ?? null;
  const t = v("TTT"), ff = v("FF"), fx = v("FX1"), n = v("N"), p = v("R101");
  return {
    time: forecast.steps[best]!, temperature_c: t === null ? null : r1(t - 273.15), precipitation_mm: r1(v("RR1c")),
    precipitation_probability_percent: p === null ? null : Math.round(p), cloud_cover_percent: n === null ? null : Math.round(n),
    wind_speed_kmh: ff === null ? null : r1(ff * 3.6), wind_gust_kmh: fx === null ? null : r1(fx * 3.6),
    note: "Forecast value for the current hour from the latest DWD model run, not a measurement.",
  };
}

/** Pure mapping: optional "now" block plus one daily summary per local calendar day the forecast covers, from `notBefore` on. */
export function mapForecast(forecast: Forecast, station: Station, distanceKm: number, days: number, simulated: boolean, opts: { notBefore?: string; now?: Date; match?: unknown } = {}) {
  const dates = [...new Set(forecast.steps.map(s => berlinDate.format(new Date(s))))].filter(d => !opts.notBefore || d >= opts.notBefore);
  const daily = [] as { date: string; hours_available: number; summary: ReturnType<typeof mapWeather>["daily"] }[];
  for (const date of dates) {
    if (daily.length >= days) break;
    const w = mapWeather(forecast, station, distanceKm, date, simulated);
    daily.push({ date, hours_available: w.hours_available, summary: w.daily });
  }
  if (!daily.length) throw new DataForSeoError("Forecast does not cover the requested days", "bad_response");
  return {
    simulated,
    source: "Deutscher Wetterdienst (DWD) MOSMIX forecast, official Open Data",
    forecast_issued_at: forecast.issued_at,
    station: { id: station.id, name: station.name, latitude: station.latitude, longitude: station.longitude, distance_km: Math.round(distanceKm * 10) / 10, elevation_m: station.elevation_m },
    match: opts.match ?? { by: "coordinates" },
    now: nowBlock(forecast, opts.now ?? new Date(forecast.steps[0]!)),
    days_requested: days, days_returned: daily.length,
    days: daily,
    time_zone_note: "Calendar days follow Europe/Berlin; outside Central Europe a day may start or end a few hours off local midnight.",
    attribution: ATTRIBUTION,
    coverage: "Statistical point forecast for the named station, which can be some kilometers and meters of height away from your place. Days at the end of the range can be partial (see hours_available).",
  };
}

export async function forecastFor(i: Input, mode: "sandbox" | "live", fetchImpl: typeof fetch = fetch, now: Date = new Date()) {
  const r = resolveStation(i);
  if ("error" in r) throw new DataForSeoError(r.error, "bad_request");
  const today = berlinToday(now);
  if (mode === "sandbox") return mapForecast(parseMosmix(simulatedKml(r.station.id, today), r.station.id), r.station, r.distanceKm, i.days, true, { now, match: r.match });
  const kml = unzipKmz(await getBytes(weatherUrl(r.station.id), "application/vnd.google-earth.kmz", fetchImpl));
  return mapForecast(parseMosmix(kml, r.station.id), r.station, r.distanceKm, i.days, false, { notBefore: today, now, match: r.match });
}

const example = { place: "Rosenheim", days: 3 } as Input;
const exampleOutput = () => {
  const r = resolveStation(example) as Exclude<ReturnType<typeof resolveStation>, { error: string }>;
  return mapForecast(parseMosmix(simulatedKml(r.station.id, "2026-12-02"), r.station.id), r.station, r.distanceKm, example.days, true, { now: new Date("2026-12-02T09:00:00Z"), match: r.match });
};

export function createWeatherForecast(fetchImpl: typeof fetch = fetch): ServiceDefinition<Input, ReturnType<typeof mapForecast>> {
  return {
    id: cfg.id, name: cfg.name, route: cfg.route, priceUsdc: cfg.priceUsdc, enabled: cfg.enabled,
    cacheTtlSeconds: cfg.cacheTtlSeconds, limits: { maxInputs: cfg.maxInputs, maxResults: cfg.maxResults },
    upstream: { endpoint: cfg.dataforseoEndpoint, maxCostUsd: cfg.maxUpstreamCostUsd },
    summary: `Official German Weather Service (DWD) forecast for about 5,600 places worldwide (densest in Europe): the current hour (temperature, rain, wind, clouds) plus one summary per day for 1 to ${MAX_DAYS} days (min/max temperature, rain total and probability, wind and gusts, cloud cover, sunshine). Give a city name or coordinates.`,
    notice: "Weather comes straight from the German Weather Service (DWD) Open Data; the request contains only a station id, no coordinates. Unknown place names and points without a DWD station within 40 km are refused before payment. Sandbox results are simulated.",
    inputSchema,
    validateInput: i => { const r = resolveStation(i); return "error" in r ? r.error : null; },
    estimateCostUsd: () => 0, buildRequest: i => [i],
    // Fixture/replay shape: { station_id, weather_kml }
    mapResult: (task, i) => {
      const r = obj(arr(task.result)[0]);
      const station = stationById(str(r.station_id) ?? "");
      if (!station) throw new DataForSeoError("Unknown station", "bad_response");
      const dist = i.latitude !== undefined ? haversineKm(i.latitude, i.longitude!, station.latitude, station.longitude) : 0;
      return mapForecast(parseMosmix(str(r.weather_kml) ?? "", station.id), station, dist, i.days, true, { match: i.place ? { by: "place", query: i.place, alternatives: [] } : { by: "coordinates" } });
    },
    executeRemote: (i, mode) => forecastFor(i, mode, fetchImpl),
    example,
    outputExample: compactExample(exampleOutput()),
  };
}
export const weatherForecast = createWeatherForecast();
