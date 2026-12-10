/**
 * Coinbase Bazaar discovery metadata: one provider name, an icon and up to 5 search tags per service
 * (the x402 SDK drops tags beyond 5, longer than 32 characters or non-ASCII).
 */
export const BAZAAR_SERVICE_NAME = "Agent Data API";
export const BAZAAR_ICON_PATH = "/icon.png";

const SEO = ["seo", "keywords"];
const SERP = ["seo", "serp", "search"];
const DOMAIN = ["seo", "domain", "competitors"];
const WEB = ["web", "scraping", "website"];
const CONTENT = ["content", "video", "agencies", "planning"];

const TAGS: Record<string, string[]> = {
  "keyword-metrics": [...SEO, "search-volume", "google-ads", "cpc"],
  "keyword-ideas": [...SEO, "keyword-research", "suggestions", "google"],
  "keyword-difficulty": [...SEO, "keyword-difficulty", "keyword-research", "google"],
  "search-intent": [...SEO, "search-intent", "classification", "google"],
  "ai-keyword-demand": [...SEO, "ai-search", "llm", "geo"],
  "google-trends": [...SEO, "google-trends", "trends", "seasonality"],
  "google-serp": [...SERP, "google", "rankings"],
  "bing-serp": [...SERP, "bing", "rankings"],
  "news-search": ["news", "google-news", "search", "media", "serp"],
  "image-search": ["images", "google-images", "search", "serp", "media"],
  "local-business": ["local", "google-maps", "places", "local-seo", "businesses"],
  "local-market-check": ["local-seo", "local", "google-maps", "serp", "competitors"],
  competitors: [...DOMAIN, "competitor-analysis", "seo-tools"],
  "ranked-keywords": [...DOMAIN, "rankings", "keywords"],
  "keywords-for-site": [...SEO, "domain", "keyword-research", "website"],
  "keyword-gap": [...DOMAIN, "keyword-gap", "keywords"],
  "domain-overview": [...DOMAIN, "traffic", "rankings"],
  "traffic-estimate": [...DOMAIN, "traffic", "analytics"],
  "domain-technologies": ["domain", "technology", "cms", "tech-stack", "website"],
  "page-audit": ["seo", "seo-audit", "technical-seo", "website", "on-page"],
  "website-content": [...WEB, "markdown", "extract"],
  "website-changes": [...WEB, "monitoring", "changes"],
  "website-check": ["website", "uptime", "ssl", "sitemap", "monitoring"],
  "dns-check": ["dns", "email", "dmarc", "spf", "domain"],
  "business-profile": ["local-seo", "google-business", "reviews", "google-maps", "local"],
  "backlinks-summary": ["seo", "backlinks", "links", "domain", "off-page"],
  lighthouse: ["pagespeed", "lighthouse", "core-web-vitals", "performance", "seo"],
  "youtube-search": ["youtube", "video", "search", "serp", "content"],
  "google-ai-mode": ["ai-search", "google", "geo", "ai-visibility", "serp"],
  "chatgpt-answer": ["ai-search", "chatgpt", "geo", "ai-visibility", "llm"],
  "public-holidays": ["holidays", "calendar", "germany", "austria", "switzerland"],
  "exchange-rates": ["fx", "exchange-rates", "currency", "ecb", "finance"],
  "vat-check": ["vat", "tax", "eu", "company", "b2b"],
  "domain-profile": ["domain", "whois", "rdap", "wikidata", "seo"],
  "us-market-size": ["census", "usa", "local", "market", "competition"],
  "weather-forecast": ["weather", "forecast", "germany", "dwd", "open-data"],
  "regional-data": ["places", "travel", "germany", "bavaria", "open-data"],
  "open-data-search": ["open-data", "government", "germany", "datasets", "search"],
  "video-recipes": [...CONTENT, "social-media"],
  "shoot-day-plan": [...CONTENT, "scheduling"],
  "content-month-plan": [...CONTENT, "social-media"],
  "content-plan-shift": [...CONTENT, "calendar"],
  "video-project-plan": [...CONTENT, "project-management"],
  "shoot-location-check": ["weather", "sunrise", "location", "video", "germany"],
};

/** Tags for one service; falls back to a generic set so a new service is never untagged. */
export const bazaarTags = (serviceId: string): string[] => (TAGS[serviceId] ?? ["data", "api", "agents"]).slice(0, 5);
