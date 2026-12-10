/**
 * Central commercial configuration for every service.
 * Change prices, limits, cost ceilings, cache TTLs or switch a service off here.
 * A service can also be switched off at runtime without a rebuild via
 * DISABLED_SERVICES=keyword-ideas,competitors in .env.
 *
 * Upstream prices below are DataForSEO list prices (Live mode) as published on
 * dataforseo.com/pricing, checked 2026-10-20. Re-check them before changing limits.
 *
 * Pricing: fixed prices per call, set just below the comparable ConnSkill endpoint
 * (agent.connskill.com/.well-known/x402, checked 2026-10-20) and always above our
 * worst-case DataForSEO cost plus the facilitator fee (enforced by tests and at startup).
 */

/** CDP facilitator: first 1,000 settlements/month free, then $0.001 each (gas included). */
export const FACILITATOR_FEE_USD = 0.001;

export interface ServiceConfig {
  id: string;
  name: string;
  route: string;
  /** Worst-case DataForSEO list price for one request at maxInputs/maxResults. */
  worstCaseUsd: number;
  /** Selling price per request in USDC (decimal string, sent as-is to x402). */
  priceUsdc: string;
  /** Comparable market price (ConnSkill) we stay below; null if there is no comparable endpoint. */
  referencePriceUsdc: string | null;
  enabled: boolean;
  /** Max items the caller may send (keywords, domains, ...). */
  maxInputs: number;
  /** Max items we return (and request from DataForSEO via limit/depth). */
  maxResults: number;
  dataforseoEndpoint: string;
  /** Hard ceiling for one upstream call; requests whose worst-case estimate exceeds this are refused before payment. */
  maxUpstreamCostUsd: number;
  cacheTtlSeconds: number;
  /** Upstream calls per minute we allow ourselves for this endpoint (DataForSEO account-wide limits apply). */
  upstreamPerMinute: number;
  /** Per-service upstream timeout, overriding DATAFORSEO_TIMEOUT_MS (slow endpoints). Must stay below Caddy's response_header_timeout. */
  upstreamTimeoutMs?: number;
  /** Website grouping: "data" (default, SEO and open data) or "content" (content planning for agencies and video teams). */
  category?: ServiceCategory;
}

export type ServiceCategory = "data" | "content";

/** Bounded website extraction and regional dataset limits, shared by validation and mapping. */
export const CONTENT_LIMITS = { textChars: 12000, headings: 40, headingChars: 200, links: 40, urlChars: 2000, changes: 40 } as const;
export const WEBSITE_CHECK_LIMITS = { links: 2, requests: 4, timeoutMs: 8000, sitemapBytes: 65536, headerBytes: 16384, headerValueChars: 200 } as const;
export const CATALOG_LIMITS = { queryChars: 80, results: 10, resources: 3, urls: 2, titleChars: 200, descriptionChars: 500, fieldChars: 300, idChars: 200, responseBytes: 2097152, timeoutMs: 10000 } as const;
export const CATALOG_SOURCES = { govdata: "https://ckan.govdata.de/api/3/action/package_search", openbydata: "https://open.bydata.de/api/hub/search/search" } as const;
/** Content planning services (shoot planning, recipes, month plans, location check): bounded inputs shared by validation and mapping. */
export const PLAN_LIMITS = {
  shoots: 12, titleChars: 120, locationChars: 80, equipmentItems: 10, equipmentChars: 60, recipeResults: 5,
  queryChars: 60, hourlyHours: 24, areaResults: 10, timeoutMs: 8000, responseBytes: 262144, forecastDays: 9,
  /** Weather: compressed forecast file and its unpacked size are capped; stations further away are not used. */
  forecastUnpackedBytes: 4194304, maxStationKm: 40,
  /** Month plan and re-scheduling. */
  planPosts: 30, planSpanDays: 62, shiftPosts: 40, existingDates: 60,
} as const;
/** Fixed public read-only hosts for the shoot-location-check package (one GET each, no key, no redirects). */
export const PLAN_SOURCES = {
  /** Official DWD Open Data (MOSMIX_L single-station forecasts). Only a station id is ever put in the path. */
  weather: "https://opendata.dwd.de/weather/local_forecasts/mos/MOSMIX_L/single_stations",
  protectedAreas: "https://www.lfu.bayern.de/gdi/wfs/natur/schutzgebiete",
} as const;
/** Fixed free public sources for the small reference services (one GET each after payment, no key, no redirects). */
export const FREE_SOURCES = {
  ecbDaily: "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml",
  vies: "https://ec.europa.eu/taxation_customs/vies/rest-api/ms",
} as const;
/** Domain profile: fixed public hosts (RDAP servers come from the IANA bootstrap list, https only). */
export const DOMAIN_PROFILE_SOURCES = {
  rdapBootstrap: "https://data.iana.org/rdap/dns.json",
  wayback: "https://archive.org/wayback/available",
  wikidataSparql: "https://query.wikidata.org/sparql",
} as const;
/** US Census Bureau API (free key in CENSUS_API_KEY; without it the service is switched off in live mode). Vintages checked 2026-12-02. */
export const CENSUS_SOURCES = { base: "https://api.census.gov/data", cbpYear: "2023", acsYear: "2023" } as const;
/** Business types for us-market-size, mapped to 6-digit NAICS 2017 codes used by County Business Patterns. */
export const US_BUSINESS_TYPES: Record<string, { naics: string; label: string }> = {
  dentist: { naics: "621210", label: "Offices of dentists" },
  doctor: { naics: "621111", label: "Offices of physicians" },
  chiropractor: { naics: "621310", label: "Offices of chiropractors" },
  physical_therapist: { naics: "621340", label: "Offices of physical, occupational and speech therapists" },
  veterinarian: { naics: "541940", label: "Veterinary services" },
  lawyer: { naics: "541110", label: "Offices of lawyers" },
  accountant: { naics: "541211", label: "Offices of certified public accountants" },
  real_estate_agent: { naics: "531210", label: "Offices of real estate agents and brokers" },
  insurance_agency: { naics: "524210", label: "Insurance agencies and brokerages" },
  restaurant: { naics: "722511", label: "Full-service restaurants" },
  fast_food: { naics: "722513", label: "Limited-service restaurants" },
  coffee_shop: { naics: "722515", label: "Snack and nonalcoholic beverage bars" },
  bar: { naics: "722410", label: "Drinking places" },
  bakery: { naics: "311811", label: "Retail bakeries" },
  hair_salon: { naics: "812112", label: "Beauty salons" },
  barber: { naics: "812111", label: "Barber shops" },
  nail_salon: { naics: "812113", label: "Nail salons" },
  gym: { naics: "713940", label: "Fitness and recreational sports centers" },
  auto_repair: { naics: "811111", label: "General automotive repair" },
  plumber_hvac: { naics: "238220", label: "Plumbing, heating and air-conditioning contractors" },
  electrician: { naics: "238210", label: "Electrical contractors" },
  roofer: { naics: "238160", label: "Roofing contractors" },
  landscaper: { naics: "561730", label: "Landscaping services" },
  cleaning_service: { naics: "561720", label: "Janitorial services" },
  hotel: { naics: "721110", label: "Hotels and motels" },
  florist: { naics: "453110", label: "Florists" },
  photographer: { naics: "541921", label: "Photography studios, portrait" },
  marketing_agency: { naics: "541810", label: "Advertising agencies" },
  it_services: { naics: "541511", label: "Custom computer programming services" },
  daycare: { naics: "624410", label: "Child day care services" },
};

/** Manual OSM pilot import only; no public Overpass backend for buyer calls. */
export const OSM_IMPORT = {
  endpoint: "https://overpass-api.de/api/interpreter",
  region: "chiemsee-pilot", bbox: [47.75, 12.30, 47.95, 12.60] as readonly number[],
  timeoutMs: 30000, queryTimeoutSeconds: 25, queryMemoryBytes: 67108864,
  responseBytes: 5242880, elements: 10000, tagChars: 200,
} as const;
export const REGIONAL_LIMITS = { records: 10000, results: 20, queryChars: 80 } as const;
/** DNS check: bounded records per type, value length and resolver timeout per query. */
export const DNS_LIMITS = { records: 10, valueChars: 300, timeoutMs: 3000 } as const;

export const DFS_PRICES = {
  /** Google Ads search_volume Live: flat per task, independent of keyword count. */
  googleAdsLivePerTask: 0.09,
  /** DataForSEO Labs: per task + per returned item. */
  labsPerTask: 0.012,
  labsPerItem: 0.00012,
  /** SERP Google Organic Live: per 10-result page. */
  serpLivePerPage: 0.002,
  /** AI Optimization keyword search volume: per task + per keyword. */
  aiKeywordPerTask: 0.01,
  aiKeywordPerItem: 0.0001,
  /** Google Trends Explore Live: per task (up to 5 keywords). */
  trendsLivePerTask: 0.011,
  /** Google Maps SERP Live: per 100 results (depth rounded up). */
  mapsLivePer100: 0.002,
  /** Bing Organic SERP Live: per 10-result page. */
  bingLivePerPage: 0.002,
  /** On-Page Instant Pages: base price per page; JavaScript/resources/browser rendering add-ons are never requested. */
  instantPagesPerPage: 0.00015,
  /** Google News and Images SERP Live: per result page (assumed equal to the other SERP Live endpoints, to be confirmed against a real `cost`). */
  newsLivePerPage: 0.002,
  imagesLivePerPage: 0.002,
  /** Domain Analytics Technologies, domain_technologies Live: per task. */
  domainTechPerTask: 0.012,
  /** Prices below checked on dataforseo.com/pricing 2026-12-01 (after the 2026-07-01 price update). */
  /** Business Data Google My Business Info Live: per profile. */
  businessInfoLive: 0.0054,
  /** Backlinks API (no monthly minimum since 2026-07-01): per task + per returned row; summary returns one row. */
  backlinksPerTask: 0.024,
  backlinksPerRow: 0.000036,
  /** On-Page Lighthouse Live: per task (same price live or queued). */
  lighthouseLive: 0.005,
  /** YouTube organic SERP Live: per block of 20 results. */
  youtubeLivePer20: 0.002,
  /** Google AI Mode SERP Live: per SERP. */
  aiModeLive: 0.004,
  /** AI Optimization ChatGPT LLM Scraper Live (advanced): per result, same price with or without web search (checked 2026-12-09). */
  chatgptScraperLive: 0.004,
} as const;

const labs = (items: number) => DFS_PRICES.labsPerTask + items * DFS_PRICES.labsPerItem;

/** Switched off 2026-12-01 (never bought by an outside wallet): bing-serp, image-search, shoot-location-check, website-changes, shoot-day-plan. Code stays; set enabled: true to bring one back. */
export const SERVICE_CONFIG: Record<string, ServiceConfig> = {
  "video-recipes": {
    id: "video-recipes", name: "Video Recipes (Shot Lists)", route: "/api/v1/video-recipes",
    worstCaseUsd: 0, priceUsdc: "0.01", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: PLAN_LIMITS.recipeResults,
    dataforseoEndpoint: "local:video-recipes", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 0, upstreamPerMinute: 30, category: "content",
  },
  "shoot-day-plan": {
    id: "shoot-day-plan", name: "Shoot Day Planner", route: "/api/v1/shoot-day-plan",
    worstCaseUsd: 0, priceUsdc: "0.03", referencePriceUsdc: null,
    enabled: false, maxInputs: PLAN_LIMITS.shoots, maxResults: PLAN_LIMITS.shoots,
    dataforseoEndpoint: "local:shoot-day-plan", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 0, upstreamPerMinute: 30, category: "content",
  },
  "content-month-plan": {
    id: "content-month-plan", name: "Content Month Plan", route: "/api/v1/content-month-plan",
    worstCaseUsd: 0, priceUsdc: "0.05", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: PLAN_LIMITS.planPosts,
    dataforseoEndpoint: "local:content-month-plan", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 0, upstreamPerMinute: 30, category: "content",
  },
  "content-plan-shift": {
    id: "content-plan-shift", name: "Content Plan Re-Schedule", route: "/api/v1/content-plan-shift",
    worstCaseUsd: 0, priceUsdc: "0.02", referencePriceUsdc: null,
    enabled: true, maxInputs: PLAN_LIMITS.shiftPosts, maxResults: PLAN_LIMITS.shiftPosts,
    dataforseoEndpoint: "local:content-plan-shift", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 0, upstreamPerMinute: 30, category: "content",
  },
  "video-project-plan": {
    id: "video-project-plan", name: "Video Project Plan", route: "/api/v1/video-project-plan",
    worstCaseUsd: 0, priceUsdc: "0.08", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: PLAN_LIMITS.shoots,
    dataforseoEndpoint: "local:video-project-plan", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 0, upstreamPerMinute: 30, category: "content",
  },
  "shoot-location-check": {
    id: "shoot-location-check", name: "Shoot Location Check (package)", route: "/api/v1/shoot-location-check",
    worstCaseUsd: 0, priceUsdc: "0.04", referencePriceUsdc: null,
    enabled: false, maxInputs: 1, maxResults: PLAN_LIMITS.areaResults,
    dataforseoEndpoint: "direct:shoot-location-check", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 0, upstreamPerMinute: 10, category: "content",
  },
  "weather-forecast": {
    id: "weather-forecast", name: "Weather Forecast (DWD)", route: "/api/v1/weather-forecast",
    worstCaseUsd: 0, priceUsdc: "0.003", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: PLAN_LIMITS.forecastDays + 1,
    dataforseoEndpoint: "direct:weather-forecast", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 0, upstreamPerMinute: 30,
  },
  "dns-check": {
    id: "dns-check", name: "DNS and Email Check", route: "/api/v1/dns-check",
    worstCaseUsd: 0, priceUsdc: "0.005", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: DNS_LIMITS.records,
    dataforseoEndpoint: "direct:dns-check", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 0, upstreamPerMinute: 20,
  },
  "business-profile": {
    id: "business-profile", name: "Google Business Profile", route: "/api/v1/business-profile",
    worstCaseUsd: DFS_PRICES.businessInfoLive, priceUsdc: "0.02", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: 1,
    dataforseoEndpoint: "/v3/business_data/google/my_business_info/live", maxUpstreamCostUsd: 0.01,
    cacheTtlSeconds: 24 * 3600, upstreamPerMinute: 30,
  },
  "backlinks-summary": {
    id: "backlinks-summary", name: "Backlinks Summary", route: "/api/v1/backlinks-summary",
    worstCaseUsd: DFS_PRICES.backlinksPerTask + DFS_PRICES.backlinksPerRow, priceUsdc: "0.05", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: 5,
    dataforseoEndpoint: "/v3/backlinks/summary/live", maxUpstreamCostUsd: 0.03,
    cacheTtlSeconds: 7 * 24 * 3600, upstreamPerMinute: 30,
  },
  lighthouse: {
    id: "lighthouse", name: "Lighthouse PageSpeed Check", route: "/api/v1/lighthouse",
    worstCaseUsd: DFS_PRICES.lighthouseLive, priceUsdc: "0.015", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: 8,
    dataforseoEndpoint: "/v3/on_page/lighthouse/live/json", maxUpstreamCostUsd: 0.01,
    cacheTtlSeconds: 3600, upstreamPerMinute: 20,
  },
  "youtube-search": {
    id: "youtube-search", name: "YouTube Search", route: "/api/v1/youtube-search",
    worstCaseUsd: DFS_PRICES.youtubeLivePer20, priceUsdc: "0.015", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: 20,
    dataforseoEndpoint: "/v3/serp/youtube/organic/live/advanced", maxUpstreamCostUsd: 0.005,
    cacheTtlSeconds: 6 * 3600, upstreamPerMinute: 30,
  },
  "google-ai-mode": {
    id: "google-ai-mode", name: "Google AI Mode Answer", route: "/api/v1/google-ai-mode",
    worstCaseUsd: DFS_PRICES.aiModeLive, priceUsdc: "0.02", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: 20,
    dataforseoEndpoint: "/v3/serp/google/ai_mode/live/advanced", maxUpstreamCostUsd: 0.01,
    cacheTtlSeconds: 6 * 3600, upstreamPerMinute: 30,
  },
  "chatgpt-answer": {
    id: "chatgpt-answer", name: "ChatGPT Answer", route: "/api/v1/chatgpt-answer",
    worstCaseUsd: DFS_PRICES.chatgptScraperLive, priceUsdc: "0.02", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: 20,
    dataforseoEndpoint: "/v3/ai_optimization/chat_gpt/llm_scraper/live/advanced", maxUpstreamCostUsd: 0.01,
    // Answers take up to ~2 minutes upstream (live test: 14 s); allow 3 minutes so a paid call is not cut off.
    cacheTtlSeconds: 6 * 3600, upstreamPerMinute: 20, upstreamTimeoutMs: 180_000,
  },
  "public-holidays": {
    id: "public-holidays", name: "Public Holidays DE/AT/CH", route: "/api/v1/public-holidays",
    worstCaseUsd: 0, priceUsdc: "0.002", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: 30,
    dataforseoEndpoint: "local:public-holidays", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 0, upstreamPerMinute: 60,
  },
  "exchange-rates": {
    id: "exchange-rates", name: "ECB Exchange Rates", route: "/api/v1/exchange-rates",
    worstCaseUsd: 0, priceUsdc: "0.002", referencePriceUsdc: null,
    enabled: true, maxInputs: 40, maxResults: 40,
    dataforseoEndpoint: "direct:exchange-rates", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 1800, upstreamPerMinute: 20,
  },
  "vat-check": {
    id: "vat-check", name: "EU VAT Number Check", route: "/api/v1/vat-check",
    worstCaseUsd: 0, priceUsdc: "0.005", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: 1,
    dataforseoEndpoint: "direct:vat-check", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 0, upstreamPerMinute: 20,
  },
  "domain-profile": {
    id: "domain-profile", name: "Domain Profile", route: "/api/v1/domain-profile",
    worstCaseUsd: 0, priceUsdc: "0.01", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: 3,
    dataforseoEndpoint: "direct:rdap+wayback+wikidata", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 24 * 3600, upstreamPerMinute: 20,
  },
  "us-market-size": {
    id: "us-market-size", name: "US Local Market Size", route: "/api/v1/us-market-size",
    worstCaseUsd: 0, priceUsdc: "0.02", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: 1,
    dataforseoEndpoint: "direct:census-cbp+acs", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 7 * 24 * 3600, upstreamPerMinute: 20,
  },
  "open-data-search": {
    id: "open-data-search", name: "Open Data Catalog Search", route: "/api/v1/open-data-search",
    worstCaseUsd: 0, priceUsdc: "0.01", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: CATALOG_LIMITS.results,
    dataforseoEndpoint: "catalog:search", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 900, upstreamPerMinute: 10,
  },
  "website-check": {
    id: "website-check", name: "Website Check (package)", route: "/api/v1/website-check",
    worstCaseUsd: 0, priceUsdc: "0.04", referencePriceUsdc: null,
    enabled: true, maxInputs: WEBSITE_CHECK_LIMITS.links + 1, maxResults: WEBSITE_CHECK_LIMITS.requests,
    dataforseoEndpoint: "direct:website-check", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 0, upstreamPerMinute: 10,
  },
  "website-content": {
    id: "website-content", name: "Website Content", route: "/api/v1/website-content",
    worstCaseUsd: DFS_PRICES.instantPagesPerPage, priceUsdc: "0.005", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: 40,
    dataforseoEndpoint: "/v3/on_page/content_parsing/live", maxUpstreamCostUsd: 0.005,
    cacheTtlSeconds: 300, upstreamPerMinute: 30,
  },
  "website-changes": {
    id: "website-changes", name: "Website Changes", route: "/api/v1/website-changes",
    worstCaseUsd: DFS_PRICES.instantPagesPerPage, priceUsdc: "0.025", referencePriceUsdc: null,
    enabled: false, maxInputs: 1, maxResults: 40,
    dataforseoEndpoint: "/v3/on_page/content_parsing/live", maxUpstreamCostUsd: 0.005,
    cacheTtlSeconds: 0, upstreamPerMinute: 30,
  },
  "regional-data": {
    id: "regional-data", name: "Regional Places (Chiemgau)", route: "/api/v1/regional-data",
    worstCaseUsd: 0, priceUsdc: "0.01", referencePriceUsdc: null,
    enabled: true, maxInputs: 1, maxResults: 20,
    dataforseoEndpoint: "local:regional-data", maxUpstreamCostUsd: 0,
    cacheTtlSeconds: 0, upstreamPerMinute: 30,
  },
  "keyword-metrics": {
    id: "keyword-metrics",
    name: "Keyword Metrics",
    route: "/api/v1/keyword-metrics",
    worstCaseUsd: DFS_PRICES.googleAdsLivePerTask,
    priceUsdc: "0.12",
    referencePriceUsdc: "0.15",
    enabled: true,
    // DataForSEO accepts up to 1000 keywords per task at the same flat price.
    maxInputs: 1000,
    maxResults: 1000,
    dataforseoEndpoint: "/v3/keywords_data/google_ads/search_volume/live",
    // Google Ads Live is a flat $0.09/task: thinnest margin of all services. See docs/DATAFORSEO.md "Preise".
    maxUpstreamCostUsd: 0.1,
    cacheTtlSeconds: 24 * 3600,
    // DataForSEO limits Google Ads Live to 12 requests/minute per account.
    upstreamPerMinute: 10,
  },
  "keyword-ideas": {
    id: "keyword-ideas",
    name: "Keyword Ideas",
    route: "/api/v1/keyword-ideas",
    worstCaseUsd: labs(25),
    priceUsdc: "0.025",
    referencePriceUsdc: "0.03",
    enabled: true,
    maxInputs: 1,
    maxResults: 25,
    dataforseoEndpoint: "/v3/dataforseo_labs/google/keyword_suggestions/live",
    maxUpstreamCostUsd: 0.03,
    cacheTtlSeconds: 24 * 3600,
    upstreamPerMinute: 60,
  },
  "google-serp": {
    id: "google-serp",
    name: "Google SERP",
    route: "/api/v1/google-serp",
    worstCaseUsd: DFS_PRICES.serpLivePerPage,
    priceUsdc: "0.025",
    referencePriceUsdc: "0.03",
    enabled: true,
    maxInputs: 1,
    maxResults: 10,
    dataforseoEndpoint: "/v3/serp/google/organic/live/advanced",
    // Worst case assumes search operators (site:, intitle:, ... cost x5) are rejected by the adapter (phase 3).
    maxUpstreamCostUsd: 0.015,
    cacheTtlSeconds: 6 * 3600,
    upstreamPerMinute: 60,
  },
  competitors: {
    id: "competitors",
    name: "Competitor Discovery",
    route: "/api/v1/competitors",
    worstCaseUsd: labs(10),
    priceUsdc: "0.04",
    referencePriceUsdc: "0.05",
    enabled: true,
    maxInputs: 1,
    maxResults: 10,
    dataforseoEndpoint: "/v3/dataforseo_labs/google/competitors_domain/live",
    maxUpstreamCostUsd: 0.03,
    cacheTtlSeconds: 7 * 24 * 3600,
    upstreamPerMinute: 60,
  },
  "ranked-keywords": {
    id: "ranked-keywords",
    name: "Ranked Keywords",
    route: "/api/v1/ranked-keywords",
    worstCaseUsd: labs(25),
    priceUsdc: "0.04",
    referencePriceUsdc: "0.05",
    enabled: true,
    maxInputs: 1,
    maxResults: 25,
    dataforseoEndpoint: "/v3/dataforseo_labs/google/ranked_keywords/live",
    maxUpstreamCostUsd: 0.03,
    cacheTtlSeconds: 24 * 3600,
    upstreamPerMinute: 60,
  },
  "keyword-difficulty": {
    id: "keyword-difficulty",
    name: "Keyword Difficulty",
    route: "/api/v1/keyword-difficulty",
    worstCaseUsd: labs(100),
    priceUsdc: "0.04",
    referencePriceUsdc: "0.05",
    enabled: true,
    maxInputs: 100,
    maxResults: 100,
    dataforseoEndpoint: "/v3/dataforseo_labs/google/bulk_keyword_difficulty/live",
    maxUpstreamCostUsd: 0.03,
    cacheTtlSeconds: 7 * 24 * 3600,
    upstreamPerMinute: 60,
  },
  "domain-overview": {
    id: "domain-overview",
    name: "Domain Overview",
    route: "/api/v1/domain-overview",
    worstCaseUsd: labs(1),
    priceUsdc: "0.04",
    referencePriceUsdc: "0.05",
    enabled: true,
    maxInputs: 1,
    maxResults: 1,
    dataforseoEndpoint: "/v3/dataforseo_labs/google/domain_rank_overview/live",
    maxUpstreamCostUsd: 0.03,
    cacheTtlSeconds: 24 * 3600,
    upstreamPerMinute: 60,
  },
  "keyword-gap": {
    id: "keyword-gap",
    name: "Keyword Gap",
    route: "/api/v1/keyword-gap",
    worstCaseUsd: labs(25),
    priceUsdc: "0.045",
    referencePriceUsdc: "0.05",
    enabled: true,
    maxInputs: 2,
    maxResults: 25,
    dataforseoEndpoint: "/v3/dataforseo_labs/google/domain_intersection/live",
    maxUpstreamCostUsd: 0.03,
    cacheTtlSeconds: 24 * 3600,
    upstreamPerMinute: 60,
  },
  "google-trends": {
    id: "google-trends",
    name: "Google Trends",
    route: "/api/v1/google-trends",
    worstCaseUsd: DFS_PRICES.trendsLivePerTask,
    priceUsdc: "0.025",
    referencePriceUsdc: null,
    enabled: true,
    maxInputs: 5,
    maxResults: 5,
    dataforseoEndpoint: "/v3/keywords_data/google_trends/explore/live",
    maxUpstreamCostUsd: 0.02,
    cacheTtlSeconds: 24 * 3600,
    upstreamPerMinute: 60,
  },
  "local-business": {
    id: "local-business",
    name: "Local Business Search",
    route: "/api/v1/local-business",
    worstCaseUsd: DFS_PRICES.mapsLivePer100,
    priceUsdc: "0.03",
    referencePriceUsdc: null,
    enabled: true,
    maxInputs: 1,
    maxResults: 20,
    dataforseoEndpoint: "/v3/serp/google/maps/live/advanced",
    maxUpstreamCostUsd: 0.01,
    cacheTtlSeconds: 6 * 3600,
    upstreamPerMinute: 60,
  },
  "bing-serp": {
    id: "bing-serp",
    name: "Bing SERP",
    route: "/api/v1/bing-serp",
    worstCaseUsd: DFS_PRICES.bingLivePerPage,
    priceUsdc: "0.02",
    referencePriceUsdc: null,
    enabled: false,
    maxInputs: 1,
    maxResults: 10,
    dataforseoEndpoint: "/v3/serp/bing/organic/live/advanced",
    maxUpstreamCostUsd: 0.01,
    cacheTtlSeconds: 6 * 3600,
    upstreamPerMinute: 60,
  },
  "page-audit": {
    id: "page-audit",
    name: "Page Audit",
    route: "/api/v1/page-audit",
    worstCaseUsd: DFS_PRICES.instantPagesPerPage,
    priceUsdc: "0.02",
    referencePriceUsdc: "0.03",
    enabled: true,
    maxInputs: 1,
    maxResults: 1,
    dataforseoEndpoint: "/v3/on_page/instant_pages",
    maxUpstreamCostUsd: 0.005,
    cacheTtlSeconds: 3600,
    upstreamPerMinute: 30,
  },
  "domain-technologies": {
    id: "domain-technologies",
    name: "Domain Technologies",
    route: "/api/v1/domain-technologies",
    worstCaseUsd: DFS_PRICES.domainTechPerTask,
    priceUsdc: "0.03",
    referencePriceUsdc: null,
    enabled: true,
    maxInputs: 1,
    maxResults: 1,
    dataforseoEndpoint: "/v3/domain_analytics/technologies/domain_technologies/live",
    maxUpstreamCostUsd: 0.02,
    cacheTtlSeconds: 7 * 24 * 3600,
    upstreamPerMinute: 60,
  },
  "keywords-for-site": {
    id: "keywords-for-site",
    name: "Keywords for Site",
    route: "/api/v1/keywords-for-site",
    worstCaseUsd: labs(25),
    priceUsdc: "0.04",
    referencePriceUsdc: "0.05",
    enabled: true,
    maxInputs: 1,
    maxResults: 25,
    dataforseoEndpoint: "/v3/dataforseo_labs/google/keywords_for_site/live",
    maxUpstreamCostUsd: 0.03,
    cacheTtlSeconds: 24 * 3600,
    upstreamPerMinute: 60,
  },
  "traffic-estimate": {
    id: "traffic-estimate",
    name: "Traffic Estimate",
    route: "/api/v1/traffic-estimate",
    worstCaseUsd: labs(10),
    priceUsdc: "0.04",
    referencePriceUsdc: "0.05",
    enabled: true,
    maxInputs: 10,
    maxResults: 10,
    dataforseoEndpoint: "/v3/dataforseo_labs/google/bulk_traffic_estimation/live",
    maxUpstreamCostUsd: 0.03,
    cacheTtlSeconds: 24 * 3600,
    upstreamPerMinute: 60,
  },
  "news-search": {
    id: "news-search",
    name: "Google News Search",
    route: "/api/v1/news-search",
    worstCaseUsd: DFS_PRICES.newsLivePerPage,
    priceUsdc: "0.02",
    referencePriceUsdc: "0.03",
    enabled: true,
    maxInputs: 1,
    maxResults: 10,
    dataforseoEndpoint: "/v3/serp/google/news/live/advanced",
    maxUpstreamCostUsd: 0.01,
    cacheTtlSeconds: 3600,
    upstreamPerMinute: 60,
  },
  "image-search": {
    id: "image-search",
    name: "Google Image Search",
    route: "/api/v1/image-search",
    worstCaseUsd: DFS_PRICES.imagesLivePerPage,
    priceUsdc: "0.02",
    referencePriceUsdc: "0.03",
    enabled: false,
    maxInputs: 1,
    maxResults: 20,
    dataforseoEndpoint: "/v3/serp/google/images/live/advanced",
    maxUpstreamCostUsd: 0.01,
    cacheTtlSeconds: 6 * 3600,
    upstreamPerMinute: 60,
  },
  "local-market-check": {
    id: "local-market-check",
    name: "Local Market Check (package)",
    route: "/api/v1/local-market-check",
    // Package: one Google organic SERP page + one Google Maps page (two upstream calls per payment, fixed).
    worstCaseUsd: DFS_PRICES.serpLivePerPage + DFS_PRICES.mapsLivePer100,
    priceUsdc: "0.09",
    referencePriceUsdc: "0.10",
    enabled: true,
    maxInputs: 1,
    maxResults: 10,
    dataforseoEndpoint: "/v3/serp/google/organic/live/advanced",
    maxUpstreamCostUsd: 0.02,
    cacheTtlSeconds: 6 * 3600,
    upstreamPerMinute: 30,
  },
  "search-intent": {
    id: "search-intent",
    name: "Search Intent",
    route: "/api/v1/search-intent",
    worstCaseUsd: labs(10),
    priceUsdc: "0.04",
    // No ConnSkill equivalent; their closest Labs-based endpoint (keyword-difficulty) is 0.05.
    referencePriceUsdc: null,
    enabled: true,
    maxInputs: 10,
    maxResults: 10,
    dataforseoEndpoint: "/v3/dataforseo_labs/google/search_intent/live",
    maxUpstreamCostUsd: 0.03,
    cacheTtlSeconds: 7 * 24 * 3600,
    upstreamPerMinute: 60,
  },
  "ai-keyword-demand": {
    id: "ai-keyword-demand",
    name: "AI Keyword Demand",
    route: "/api/v1/ai-keyword-demand",
    worstCaseUsd: DFS_PRICES.aiKeywordPerTask + 10 * DFS_PRICES.aiKeywordPerItem,
    priceUsdc: "0.04",
    referencePriceUsdc: "0.05",
    enabled: true,
    maxInputs: 10,
    maxResults: 10,
    dataforseoEndpoint: "/v3/ai_optimization/ai_keyword_data/keywords_search_volume/live",
    maxUpstreamCostUsd: 0.03,
    cacheTtlSeconds: 7 * 24 * 3600,
    upstreamPerMinute: 60,
  },
};

export function serviceConfig(id: string): ServiceConfig {
  const c = SERVICE_CONFIG[id];
  if (!c) throw new Error(`unknown service ${id}`);
  return c;
}

/**
 * Prepaid licenses sold through Digistore24 (docs/DIGISTORE.md). A license holds credits; a call costs
 * creditsOf(service) credits = its x402 list price in US cents, rounded up. Because every price is above the
 * worst-case upstream cost, one credit never costs us more than CREDIT_USD (enforced by tests), and a plan's
 * credits are bounded so that even the worst-case use of all credits stays below the net revenue of its payment.
 */
export const CREDIT_USD = 0.01;
export const creditsOf = (priceUsdc: string): number => Math.max(1, Math.ceil(Number(priceUsdc) / CREDIT_USD - 1e-9));

/** Digistore24 subscription product (English order form). Owner decision 2026-12-09: German pages sell subscriptions through
 * this product too; the German duplicate 782570 was never approved by Digistore and is no longer linked. Its plan ids stay
 * valid as legacy pairs, so a license bought there would still activate. Orders for any other product are ignored. */
export const LICENSE_PRODUCT_ID = "781603";
/**
 * Owner decision 2026-12-03: subscriptions and one-time credit packs are separate Digistore products (EN + DE each), so an
 * order form never mixes a subscription with a one-time purchase. 781603/782570 = subscriptions. Packs: 782635 (EN) and
 * 782609 (DE). Earlier pack plans in 781603/782570 stay valid as legacy pairs.
 */
export const LICENSE_PACK_PRODUCT_ID: string | null = "782635";
export const LICENSE_PACK_PRODUCT_ID_DE: string | null = "782609";

export interface LicensePlan {
  /** Stable internal key (pricing page, tests). */
  key: string;
  /** Digistore24 payment plan id of product 781603; null = not set up in Digistore yet (cannot be bought or activated). */
  id: string | null;
  /** Payment plan id of the same plan in the German product; null = German pages sell the English product's plan. */
  idDe: string | null;
  /** Earlier product/plan id pairs of this plan that still activate (licenses bought before a product move). */
  legacy?: { product: string; plan: string }[];
  name: { de: string; en: string };
  /** "abo" = subscription, "pack" = one-time credit pack. */
  kind: "abo" | "pack";
  /** Shown apart from the regular plans (higher price, for agencies). */
  separate?: boolean;
  /** Highlighted as the recommended plan. */
  featured?: boolean;
  /** Gross EUR price of the first payment and of each later payment (null = one-time). */
  firstEur: number;
  nextEur: number | null;
  /** Billing period in months for subscriptions; one-time packs are valid for validDays after payment. */
  periodMonths: number | null;
  validDays: number | null;
  /** Credits granted per payment (unused credits expire with the period). */
  credits: number;
  /** Order link of exactly this payment plan (Digistore: payment plans -> link); null = general product link (DIGISTORE_BUY_URL). */
  buyUrl: string | null;
}

/**
 * Plans (owner decision 2026-12-02): subscriptions from 8.99 EUR, one-time packs of 15 / 30 / 50 EUR, Agency shown apart.
 * Pricier plans give clearly more credits per euro. Ids 1588688/1588691/1588693/1588694 are the existing Digistore plans
 * that have to be changed to these prices in Digistore; null = plan still to be created there.
 */
export const LICENSE_PLANS: LicensePlan[] = [
  { key: "starter", id: "1588688", idDe: null, legacy: [{ product: "782570", plan: "1590414" }], name: { de: "Starter", en: "Starter" }, kind: "abo", firstEur: 8.99, nextEur: 8.99, periodMonths: 1, validDays: null, credits: 220, buyUrl: null },
  { key: "growth", id: "1588693", idDe: null, legacy: [{ product: "782570", plan: "1590416" }], name: { de: "Growth", en: "Growth" }, kind: "abo", featured: true, firstEur: 19.99, nextEur: 19.99, periodMonths: 1, validDays: null, credits: 600, buyUrl: null },
  { key: "pro", id: "1588694", idDe: null, legacy: [{ product: "782570", plan: "1590417" }], name: { de: "Pro", en: "Pro" }, kind: "abo", firstEur: 49.99, nextEur: 49.99, periodMonths: 1, validDays: null, credits: 1800, buyUrl: null },
  { key: "agency", id: "1589201", idDe: null, legacy: [{ product: "782570", plan: "1590420" }], name: { de: "Agentur", en: "Agency" }, kind: "abo", separate: true, firstEur: 99.99, nextEur: 99.99, periodMonths: 1, validDays: null, credits: 4000, buyUrl: null },
  { key: "pack15", id: "1590529", idDe: "1590498", legacy: [{ product: "781603", plan: "1588691" }, { product: "782570", plan: "1590415" }], name: { de: "Paket S", en: "Pack S" }, kind: "pack", firstEur: 15, nextEur: null, periodMonths: null, validDays: 365, credits: 300, buyUrl: null },
  { key: "pack30", id: "1590530", idDe: "1590558", legacy: [{ product: "781603", plan: "1589187" }, { product: "782570", plan: "1590418" }], name: { de: "Paket M", en: "Pack M" }, kind: "pack", firstEur: 30, nextEur: null, periodMonths: null, validDays: 365, credits: 650, buyUrl: null },
  { key: "pack50", id: "1590531", idDe: "1590499", legacy: [{ product: "781603", plan: "1589188" }, { product: "782570", plan: "1590419" }], name: { de: "Paket L", en: "Pack L" }, kind: "pack", firstEur: 50, nextEur: null, periodMonths: null, validDays: 365, credits: 1200, buyUrl: null },
];

/**
 * Assumptions for the margin check (tests): German VAT, Digistore fee 7.9 % of gross + 1 EUR (help.digistore24.com,
 * checked 2026-12-02), affiliate commission at most 40 % (owner decision 2026-12-02; Digistore computes it after VAT and fee), 1 USD <= 1 EUR.
 */
export const LICENSE_MARGIN = { vat: 0.19, feeRate: 0.079, feeFixedEur: 1, affiliateMax: 0.4 } as const;
/** What is left of one payment after VAT and the Digistore fee (base of the affiliate commission). */
export const afterFeesEur = (grossEur: number) => grossEur / (1 + LICENSE_MARGIN.vat) - (grossEur * LICENSE_MARGIN.feeRate + LICENSE_MARGIN.feeFixedEur);
/** What is left for us after VAT, fee and the highest affiliate commission. */
export const netEur = (grossEur: number) => afterFeesEur(grossEur) * (1 - LICENSE_MARGIN.affiliateMax);

/**
 * Order link of one plan: an explicit buyUrl, else the product order form with ?plan=<payment plan id>
 * (Digistore preselects that plan; help.digistore24.com article 23952609946513), else the plain product link.
 */
export function planBuyUrl(plan: LicensePlan, productUrl: string, lang: "de" | "en" = "en"): string {
  if (plan.buyUrl) return plan.buyUrl;
  // Without a German plan id, German pages use the English product and plan (subscriptions since 2026-12-09).
  const sell: "de" | "en" = lang === "de" && plan.idDe ? "de" : "en";
  const id = sell === "de" ? plan.idDe : plan.id;
  if (!id) return productUrl;
  const u = new URL(`https://www.checkout-ds24.com/product/${planProduct(plan, sell)}/`);
  u.searchParams.set("plan", id);
  return u.toString();
}

/** Digistore product that sells this plan in the given language (subscription product or pack product). */
export function planProduct(plan: LicensePlan, lang: "de" | "en"): string {
  const pack = lang === "de" ? LICENSE_PACK_PRODUCT_ID_DE : LICENSE_PACK_PRODUCT_ID;
  if (plan.kind === "pack" && pack) return pack;
  return LICENSE_PRODUCT_ID;
}

/** Every product/plan id pair that grants a license. */
const PLAN_PAIRS = (): { product: string; plan: string; p: LicensePlan }[] => LICENSE_PLANS.flatMap((p) => [
  ...(p.id ? [{ product: planProduct(p, "en"), plan: p.id, p }] : []),
  ...(p.idDe ? [{ product: planProduct(p, "de"), plan: p.idDe, p }] : []),
  ...(p.legacy ?? []).map((l) => ({ ...l, p })),
]);

/** All Digistore products that grant licenses; orders for any other product are ignored. */
export const licenseProductIds = (): string[] => [...new Set(PLAN_PAIRS().map((x) => x.product))];

/** The plan behind a Digistore payment plan id; with productId, the pair must belong together. */
export function planByDigistoreId(planId: string, productId?: string): LicensePlan | undefined {
  if (!planId) return undefined;
  return PLAN_PAIRS().find((x) => x.plan === planId && (productId === undefined || x.product === productId))?.p;
}


/** Digistore return policy (Settings -> Return policy, owner 2026-12-03): money back within this many days from the first payment. Shown on the sales pages; must match Digistore. */
export const LICENSE_REFUND_DAYS = 60;

/** Grace after the paid period ends (Digistore retries failed rebills for a few days). */
export const LICENSE_GRACE_DAYS = 3;
/** A license is re-checked against the Digistore API at most this often (and right after any IPN for its order). */
export const LICENSE_RECHECK_MS = 6 * 3600_000;
/** If the Digistore API is unreachable, a license that was valid at its last check keeps working this long. */
export const LICENSE_OFFLINE_GRACE_MS = 48 * 3600_000;
