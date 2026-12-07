import { z } from "zod";
import { DOMAIN_PROFILE_SOURCES, serviceConfig } from "../config/services.js";
import { DataForSeoError } from "../dataforseo/client.js";
import { arr, domainString, obj, str } from "./common.js";
import { getBytes } from "./shootLocationCheck.js";
import type { ServiceDefinition } from "./types.js";

/**
 * Domain profile from three free public sources (one GET each after payment, no key, no redirects):
 * RDAP (registration and expiry, via the IANA bootstrap list), the Internet Archive (first snapshot)
 * and Wikidata (is there an entity whose official website is this domain?). Each source may fail on its own.
 */
const cfg = serviceConfig("domain-profile");
const inputSchema = z.strictObject({ domain: domainString });
type Input = z.output<typeof inputSchema>;

/** Raw facts as fetched; also the fixture/replay shape. */
export interface DomainProfileRaw {
  rdap: Record<string, unknown> | null | "no_rdap";
  wayback: Record<string, unknown> | null;
  wikidata: Record<string, unknown> | null;
}

const clean = (v: unknown, max = 200) => (typeof v === "string" && v.trim() ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : null);
const isoDate = (v: unknown) => { const t = typeof v === "string" ? Date.parse(v) : NaN; return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null; };
const daysBetween = (from: Date, to: string | null) => (to ? Math.floor((Date.parse(to) - from.getTime()) / 86_400_000) : null);

function registrarName(rdap: Record<string, unknown>): string | null {
  for (const e of arr(rdap.entities)) {
    const ent = obj(e);
    if (!arr(ent.roles).includes("registrar")) continue;
    // vcardArray: ["vcard", [["fn", {}, "text", "Name"], ...]]
    for (const prop of arr(arr(ent.vcardArray)[1])) {
      const p = arr(prop);
      if (p[0] === "fn") return clean(p[3], 120);
    }
  }
  return null;
}

export function mapDomainProfile(raw: DomainProfileRaw, i: Input, simulated: boolean, now = new Date()) {
  let registration: ReturnType<typeof mapRdap> | null = null;
  if (raw.rdap && raw.rdap !== "no_rdap") registration = mapRdap(raw.rdap, now);
  const wb = obj(obj(raw.wayback?.archived_snapshots).closest);
  const ts = str(wb.timestamp);
  const firstSnapshot = ts && /^\d{8}/.test(ts) ? `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}` : null;
  const bindings = arr(obj(raw.wikidata?.results).bindings).map(obj);
  const entities = bindings.slice(0, 3).map((b) => {
    const id = str(obj(b.item).value)?.match(/Q\d+$/)?.[0] ?? null;
    return { id, label: clean(obj(b.itemLabel).value, 120), description: clean(obj(b.itemDescription).value, 200), url: id ? `https://www.wikidata.org/wiki/${id}` : null };
  }).filter((e) => e.id);
  const findings: string[] = [];
  if (registration?.days_until_expiry !== null && registration?.days_until_expiry !== undefined && registration.days_until_expiry < 45) findings.push("domain_expires_soon");
  if (raw.rdap === "no_rdap") findings.push("registry_has_no_rdap");
  if (raw.wikidata && !entities.length) findings.push("not_in_wikidata");
  if (raw.wayback && !firstSnapshot) findings.push("not_in_web_archive");
  return {
    simulated,
    domain: i.domain,
    registration,
    registration_available: raw.rdap !== null && raw.rdap !== "no_rdap",
    web_archive: raw.wayback ? { first_snapshot: firstSnapshot, years_online: firstSnapshot ? Math.max(0, Math.floor((now.getTime() - Date.parse(firstSnapshot)) / (365.25 * 86_400_000))) : null } : null,
    wikidata: raw.wikidata ? { found: entities.length > 0, entities } : null,
    findings,
    sources: "RDAP (IANA bootstrap), Internet Archive Wayback Machine, Wikidata (CC0)",
    note: "Registration data comes from the registry's public RDAP service; some country registries (e.g. .de) publish none. 'First snapshot' is the oldest copy in the Internet Archive, not necessarily the launch date. A Wikidata entity with this official website helps search engines and AI assistants recognise the business.",
  };
}

function mapRdap(rdap: Record<string, unknown>, now: Date) {
  const events = new Map<string, string | null>();
  for (const e of arr(rdap.events)) { const ev = obj(e); const a = str(ev.eventAction); if (a) events.set(a, isoDate(ev.eventDate)); }
  const expires = events.get("expiration") ?? null;
  return {
    registered: events.get("registration") ?? null,
    expires,
    last_changed: events.get("last changed") ?? null,
    days_until_expiry: daysBetween(now, expires),
    registrar: registrarName(rdap),
    status: arr(rdap.status).map((s) => clean(s, 60)).filter((s): s is string => !!s).slice(0, 8),
  };
}

/** IANA bootstrap: TLD -> RDAP base URL (https only). Cached for a day. */
let bootstrap: { at: number; map: Map<string, string> } | null = null;
async function rdapBase(tld: string, fetchImpl: typeof fetch): Promise<string | null> {
  if (!bootstrap || Date.now() - bootstrap.at > 86_400_000) {
    const doc = obj(JSON.parse((await getBytes(new URL(DOMAIN_PROFILE_SOURCES.rdapBootstrap), "application/json", fetchImpl)).toString("utf8")));
    const map = new Map<string, string>();
    for (const svc of arr(doc.services)) {
      const [tlds, urls] = arr(svc).map(arr);
      const https = (urls ?? []).map(str).find((u) => u?.startsWith("https://"));
      if (https) for (const t of tlds ?? []) if (typeof t === "string") map.set(t.toLowerCase(), https.endsWith("/") ? https : https + "/");
    }
    bootstrap = { at: Date.now(), map };
  }
  return bootstrap.map.get(tld) ?? null;
}

const soft = async <T>(p: Promise<T>): Promise<T | null> => { try { return await p; } catch { return null; } };
const json = async (url: URL, accept: string, fetchImpl: typeof fetch) => obj(JSON.parse((await getBytes(url, accept, fetchImpl)).toString("utf8")));

/** Exact official-website variants: a fast indexed Wikidata lookup instead of a text search. */
export function websiteVariants(domain: string): string[] {
  const out: string[] = [];
  for (const scheme of ["https://", "http://"]) for (const host of [domain, `www.${domain}`]) for (const slash of ["", "/"]) out.push(`${scheme}${host}${slash}`);
  return out;
}

export async function fetchDomainProfile(domain: string, fetchImpl: typeof fetch): Promise<DomainProfileRaw> {
  const tld = domain.slice(domain.lastIndexOf(".") + 1);
  const rdapP = (async () => {
    const base = await rdapBase(tld, fetchImpl);
    if (!base) return "no_rdap" as const;
    return json(new URL(`domain/${encodeURIComponent(domain)}`, base), "application/rdap+json, application/json", fetchImpl);
  })();
  const wbUrl = new URL(DOMAIN_PROFILE_SOURCES.wayback);
  wbUrl.searchParams.set("url", domain);
  wbUrl.searchParams.set("timestamp", "19900101");
  const sparql = `SELECT ?item ?itemLabel ?itemDescription WHERE { VALUES ?site { ${websiteVariants(domain).map((u) => `<${u}>`).join(" ")} } ?item wdt:P856 ?site . SERVICE wikibase:label { bd:serviceParam wikibase:language "en,de". } } LIMIT 3`;
  const wdUrl = new URL(DOMAIN_PROFILE_SOURCES.wikidataSparql);
  wdUrl.searchParams.set("query", sparql);
  const [rdap, wayback, wikidata] = await Promise.all([soft(rdapP), soft(json(wbUrl, "application/json", fetchImpl)), soft(json(wdUrl, "application/sparql-results+json", fetchImpl))]);
  if (rdap === null && wayback === null && wikidata === null) throw new DataForSeoError("All domain sources unavailable", "upstream_unavailable");
  return { rdap, wayback, wikidata };
}

export const SIMULATED_DOMAIN_PROFILE: DomainProfileRaw = {
  rdap: {
    events: [{ eventAction: "registration", eventDate: "2015-03-10T09:00:00Z" }, { eventAction: "expiration", eventDate: "2027-03-10T09:00:00Z" }],
    entities: [{ roles: ["registrar"], vcardArray: ["vcard", [["fn", {}, "text", "Example Registrar, Inc."]]] }],
    status: ["client transfer prohibited"],
  },
  wayback: { archived_snapshots: { closest: { available: true, timestamp: "20150412000000" } } },
  wikidata: { results: { bindings: [{ item: { value: "http://www.wikidata.org/entity/Q0" }, itemLabel: { value: "Example business (simulated)" }, itemDescription: { value: "simulated entity" } }] } },
};

export function createDomainProfile(fetchImpl: typeof fetch = fetch): ServiceDefinition<Input, ReturnType<typeof mapDomainProfile>> {
  return {
    id: cfg.id, name: cfg.name, route: cfg.route, priceUsdc: cfg.priceUsdc, enabled: cfg.enabled,
    cacheTtlSeconds: cfg.cacheTtlSeconds, limits: { maxInputs: cfg.maxInputs, maxResults: cfg.maxResults },
    upstream: { endpoint: cfg.dataforseoEndpoint, maxCostUsd: cfg.maxUpstreamCostUsd },
    summary: "Domain profile from public sources: registration and expiry date with registrar (RDAP), how long the website has been online (Internet Archive), and whether Wikidata knows the business by this website (helps AI assistants recognise it). Warns if the domain expires soon.",
    notice: "Public registry data; registries such as DENIC (.de) publish no RDAP data. Sandbox results are simulated.",
    inputSchema, estimateCostUsd: () => 0, buildRequest: (i) => [i],
    mapResult: (task, i) => mapDomainProfile(obj(arr(task.result)[0]) as unknown as DomainProfileRaw, i, true),
    executeRemote: async (i, mode) => {
      if (mode === "sandbox") return mapDomainProfile(SIMULATED_DOMAIN_PROFILE, i, true);
      return mapDomainProfile(await fetchDomainProfile(i.domain, fetchImpl), i, false);
    },
    example: { domain: "example.com" },
    outputExample: mapDomainProfile(SIMULATED_DOMAIN_PROFILE, { domain: "example.com" }, true, new Date("2026-12-02T00:00:00Z")),
  };
}
export const domainProfile = createDomainProfile();
