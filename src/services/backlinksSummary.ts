import { z } from "zod";
import { DFS_PRICES, serviceConfig } from "../config/services.js";
import { arr, domainString, num, obj, str } from "./common.js";
import type { ServiceDefinition } from "./types.js";

const cfg = serviceConfig("backlinks-summary");
const input = z.strictObject({ domain: domainString });
type Input = z.output<typeof input>;

const top = (v: unknown, n = 5) => Object.entries(obj(v)).filter(([k, c]) => k !== "" && typeof c === "number").sort((a, b) => (b[1] as number) - (a[1] as number)).slice(0, n).map(([k, c]) => ({ key: k.slice(0, 40), count: c as number }));

export function mapBacklinks(r: Record<string, unknown>, domain: string) {
  return {
    domain,
    domain_rank: num(r.rank),
    backlinks: num(r.backlinks), referring_domains: num(r.referring_domains), referring_main_domains: num(r.referring_main_domains),
    referring_ips: num(r.referring_ips), referring_subnets: num(r.referring_subnets),
    referring_domains_nofollow: num(r.referring_domains_nofollow), broken_backlinks: num(r.broken_backlinks), broken_pages: num(r.broken_pages),
    backlinks_spam_score: num(r.backlinks_spam_score), target_spam_score: num(obj(r.info).target_spam_score),
    first_seen: str(r.first_seen),
    top_referring_tlds: top(r.referring_links_tld), link_types: top(r.referring_links_types), top_referring_countries: top(r.referring_links_countries),
    coverage: "DataForSEO backlink index (live links, subdomains included). domain_rank is DataForSEO's 0-1000 score, not a Google metric. Counts are index estimates, not a complete list of links.",
  };
}
const example = { rank: 312, backlinks: 15400, referring_domains: 820, referring_main_domains: 790, referring_ips: 700, referring_subnets: 610, referring_domains_nofollow: 90, broken_backlinks: 35, broken_pages: 4, backlinks_spam_score: 8, info: { target_spam_score: 2 }, first_seen: "2019-03-01 10:00:00 +00:00", referring_links_tld: { de: 9000, com: 4000 }, referring_links_types: { anchor: 12000, image: 3000 }, referring_links_countries: { DE: 10000, US: 2000 } };

export const backlinksSummary: ServiceDefinition<Input, ReturnType<typeof mapBacklinks>> = {
  id: cfg.id, name: cfg.name, route: cfg.route, priceUsdc: cfg.priceUsdc, enabled: cfg.enabled,
  cacheTtlSeconds: cfg.cacheTtlSeconds, limits: { maxInputs: cfg.maxInputs, maxResults: cfg.maxResults },
  upstream: { endpoint: cfg.dataforseoEndpoint, maxCostUsd: cfg.maxUpstreamCostUsd },
  summary: "Backlink overview of one domain: backlinks, referring domains, IPs and subnets, nofollow share, broken backlinks, spam score, domain rank and top referring TLDs, link types and countries (DataForSEO Backlinks Summary Live). No list of individual links.",
  inputSchema: input,
  notice: "Index estimates from DataForSEO; they differ from Ahrefs, Semrush or Google Search Console.",
  example: { domain: "example.com" },
  outputExample: mapBacklinks(example, "example.com"),
  estimateCostUsd: () => DFS_PRICES.backlinksPerTask + DFS_PRICES.backlinksPerRow,
  buildRequest: i => [{ target: i.domain, include_subdomains: true }],
  mapResult: (task, i) => mapBacklinks(obj(arr(task.result)[0]), i.domain),
};
