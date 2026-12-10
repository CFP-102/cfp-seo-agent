import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express, { type Router } from "express";
import type { Env } from "../config/env.js";
import { agentCard, mcpServerCard } from "../discovery/cards.js";
import { buildOpenApi } from "../discovery/openapi.js";
import { buildLicenseOpenApi } from "../discovery/openapiLicense.js";
import type { Store } from "../lib/store.js";
import { createExternalUptime } from "../lib/externalUptime.js";
import { buildStatus } from "./status.js";
import { renderStatusPage } from "./statusPage.js";
import { toolNameOf } from "../services/common.js";
import type { Pipeline } from "../services/pipeline.js";
import type { ServiceDefinition } from "../services/types.js";
import { afterFeesEur, creditsOf, LICENSE_MARGIN, LICENSE_PACK_PRODUCT_ID_DE, LICENSE_PLANS, LICENSE_PRODUCT_ID, LICENSE_REFUND_DAYS, planBuyUrl, serviceConfig } from "../config/services.js";
import type { Commerce } from "../commerce/index.js";
import { FINANCE_DIRECTORY } from "../commerce/finance.js";
import { GUIDE_PATHS, GUIDES, guideArticleTemplate, guideIndexTemplate, guidePaths } from "./guides/index.js";

const PUBLIC_DIR = new URL("../../public/", import.meta.url);

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Replace {{KEY}} placeholders. Values are inserted as given: callers escape HTML where needed. */
export function render(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (m, key: string) => (key in values ? values[key]! : m));
}

function limitLabel(s: ServiceDefinition): string {
  const hasKeywords = typeof s.example === "object" && s.example !== null && "keywords" in s.example;
  if (hasKeywords) return `up to ${s.limits.maxInputs} keywords`;
  return s.limits.maxResults > 1 ? `up to ${s.limits.maxResults} results` : "1 input";
}

function card(s: ServiceDefinition, enabled: boolean): string {
  return `    <article class="card" data-id="${escapeHtml(s.id)}" data-enabled="${enabled}">
      <h3>${escapeHtml(s.name)} <span class="price">${escapeHtml(s.priceUsdc)} USDC</span></h3>
      ${s.notice && s.id === "ai-keyword-demand" ? '<span class="badge">estimates</span>' : ""}
      <p>${escapeHtml(s.summary)}</p>
      <div class="meta">
        <span>POST <code>${escapeHtml(s.route)}</code></span>
        <span>MCP tool <code>${escapeHtml(toolNameOf(s.id))}</code></span>
        <span>${escapeHtml(limitLabel(s))} · <span class="state">${enabled ? "available" : "temporarily disabled"}</span></span>
      </div>
    </article>`;
}

/** Website grouping: services for video producers get their own section. */
export const isPlanningService = (s: ServiceDefinition) => serviceConfig(s.id).category === "content";

export function siteValues(env: Env, pipeline: Pipeline, network?: string): Record<string, string> {
  const services = pipeline.services;
  const modeNote =
    env.PAYMENT_MODE === "testnet"
      ? '<p class="note">Test mode: payments use Base Sepolia test USDC (no real money).' +
        (pipeline.dataSource === "sandbox" ? " DataForSEO responses contain sandbox dummy data; local datasets retain their source date." : "") +
        "</p>"
      : pipeline.dataSource === "sandbox"
        ? '<p class="note">Development mode: responses contain sandbox dummy data.</p>'
        : "";
  const line = (s: ServiceDefinition) => `- ${s.name} (${s.priceUsdc} USDC): POST ${env.PUBLIC_BASE_URL}${s.route} — MCP tool ${toolNameOf(s.id)} — ${s.summary}`;
  return {
    ...Object.fromEntries(services.map((s) => [`${s.id.replaceAll("-", "_").toUpperCase()}_PRICE`, escapeHtml(s.priceUsdc)])),
    SERVICE_COUNT: String(services.filter(s => pipeline.isEnabled(s)).length),
    MIN_SERVICE_PRICE: String(Math.min(...services.map(s => Number(s.priceUsdc)))),
    MAX_SERVICE_PRICE: String(Math.max(...services.map(s => Number(s.priceUsdc)))),
    CASE_TOTAL_PRICE: String(Number((Number(serviceConfig("content-month-plan").priceUsdc) + Number(serviceConfig("content-plan-shift").priceUsdc)).toFixed(6))),
    NAME: escapeHtml(env.SITE_BRAND),
    BASE_URL: escapeHtml(env.PUBLIC_BASE_URL),
    NETWORK: escapeHtml(network ?? "eip155:8453"),
    MODE_NOTE: modeNote,
    CONTACT_EMAIL: escapeHtml(env.CONTACT_EMAIL || "[set CONTACT_EMAIL]"),
    PAY_TO_ADDRESS: escapeHtml(env.PAY_TO_ADDRESS),
    SERP_PRICE: escapeHtml(services.find((s) => s.id === "google-serp")!.priceUsdc),
    SERVICE_CARDS: services.filter((s) => !isPlanningService(s)).map((s) => card(s, pipeline.isEnabled(s))).join("\n"),
    SERVICE_CARDS_CONTENT: services.filter(isPlanningService).map((s) => card(s, pipeline.isEnabled(s))).join("\n"),
    SERVICE_LINES: services
      .filter((s) => pipeline.isEnabled(s) && !isPlanningService(s))
      .map(line)
      .join("\n"),
    SERVICE_LINES_CONTENT: services.filter((s) => pipeline.isEnabled(s) && isPlanningService(s)).map(line).join("\n"),
  };
}

/** Services bundled by the dashboard's full website check and the KI check (credits shown on the pricing page). */
export const FULL_CHECK_SERVICES = ["website-content", "website-check", "page-audit", "lighthouse", "lighthouse", "dns-check", "domain-profile", "domain-technologies", "backlinks-summary"];
export const AI_CHECK_SERVICES = ["google-ai-mode", "business-profile", "chatgpt-answer"];

type Lang = "de" | "en";
const eur = (n: number, lang: Lang = "de") =>
  lang === "de"
    ? n.toLocaleString("de-DE", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + "\u00a0€" // no-break space: amount and currency never split across lines
    : "€" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const num = (n: number, lang: Lang) => n.toLocaleString(lang === "de" ? "de-DE" : "en-US");

const PRICING_TEXT = {
  de: { pack: "einmalig · kein Abo", abo: "pro Monat · monatlich kündbar", popular: "Beliebt", agencies: "Für Agenturen", monthly: "jeden Monat neu", valid: (d: number) => `${d} Tage gültig`, perEur: "Credits pro €", more: (pct: number) => `+${pct} % mehr pro €`, full: "Website-Komplettchecks", or: "oder", ai: "KI-Checks", kw: "Suchvolumen-Abfragen", many: "Für viele Kunden-Websites", buyPack: "Paket kaufen", buyAbo: "Abo starten" },
  en: { pack: "one-time · no subscription", abo: "per month · cancel monthly", popular: "Popular", agencies: "For agencies", monthly: "renewed every month", valid: (d: number) => `valid ${d} days`, perEur: "credits per €", more: (pct: number) => `+${pct}% more per €`, full: "full website checks", or: "or", ai: "AI checks", kw: "search volume lookups", many: "For many client websites", buyPack: "Buy pack", buyAbo: "Subscribe" },
} as const;

/** Pricing page and dashboard: plan cards and the credit table, from src/config/services.ts. */
/** General open-data helpers (weather, rates, VAT, holidays …) stay usable via API/agents but are not part of the SEO
 * software sold through Digistore; listing them on the sales page made the offer look like several products (Digistore review 2026-12-03). */
const NOT_ON_SALES_PAGE = new Set(["regional-data", "weather-forecast", "public-holidays", "exchange-rates", "vat-check", "open-data-search"]);

export function pricingValues(env: Env, pipeline: Pipeline, lang: Lang = "de"): Record<string, string> {
  const T = PRICING_TEXT[lang];
  const enabled = pipeline.services.filter((s) => pipeline.isEnabled(s));
  const credits = (ids: string[]) => ids.reduce((n, id) => n + creditsOf(pipeline.services.find((s) => s.id === id)?.priceUsdc ?? "0"), 0);
  const full = credits(FULL_CHECK_SERVICES);
  const ai = credits(AI_CHECK_SERVICES);
  const kw = creditsOf(pipeline.services.find((s) => s.id === "keyword-metrics")?.priceUsdc ?? "0");
  type Plan = (typeof LICENSE_PLANS)[number];
  const price = (p: Plan) => p.nextEur ?? p.firstEur;
  const perEur = (p: Plan) => p.credits / price(p);
  // Value line: credits per euro, and how much more than the smallest plan of the same kind (computed, never typed in).
  const base = (p: Plan) => LICENSE_PLANS.filter((q) => q.kind === p.kind).reduce((a, b) => (perEur(b) < perEur(a) ? b : a));
  const value = (p: Plan) => {
    const b = base(p);
    const pct = Math.round((perEur(p) / perEur(b) - 1) * 100);
    return `<span>${Math.round(perEur(p))} ${T.perEur}</span>${b.key !== p.key && pct > 0 ? `<b>${T.more(pct)}</b>` : ""}`;
  };
  const card = (p: Plan) => `<article class="card plan${p.featured ? " best" : ""}${p.kind === "pack" ? " pack" : ""}">
      <div class="plan-top"><h3>${escapeHtml(p.name[lang])}</h3>${p.featured ? `<span class="badge plan-badge">${T.popular}</span>` : p.separate ? `<span class="badge plan-badge soft">${T.agencies}</span>` : ""}</div>
      <p class="plan-credits"><strong>${num(p.credits, lang)} Credits</strong><span>${p.kind === "abo" ? T.monthly : T.valid(p.validDays ?? 365)}</span></p>
      <p class="planprice"><strong class="amount">${eur(price(p), lang)}</strong><span>${p.kind === "pack" ? T.pack : T.abo}</span></p>
      <p class="plan-value">${value(p)}</p>
      <ul class="planuse">
        <li><strong>≈ ${Math.floor(p.credits / full)}</strong> ${T.full}</li>
        <li>${T.or} <strong>≈ ${Math.floor(p.credits / ai)}</strong> ${T.ai}</li>
        <li>${T.or} <strong>≈ ${Math.floor(p.credits / kw)}</strong> ${T.kw}</li>
        ${p.separate ? `<li class="plan-note">${T.many}</li>` : ""}
      </ul>
      <a class="btn${p.featured ? " primary" : ""} buy" href="${escapeHtml(planBuyUrl(p, env.DIGISTORE_BUY_URL, lang))}" rel="noopener">${p.kind === "pack" ? T.buyPack : T.buyAbo}</a>
    </article>`;
  const abos = LICENSE_PLANS.filter((p) => p.kind === "abo" && !p.separate);
  const cards = abos.map(card).join("\n");
  const agency = LICENSE_PLANS.filter((p) => p.separate).map(card).join("\n");
  const packs = LICENSE_PLANS.filter((p) => p.kind === "pack").map(card).join("\n");
  const from = Math.min(...abos.map((p) => p.nextEur ?? p.firstEur));
  const rows = enabled
    .filter((s) => serviceConfig(s.id).category !== "content" && !NOT_ON_SALES_PAGE.has(s.id))
    .sort((a, b) => creditsOf(a.priceUsdc) - creditsOf(b.priceUsdc) || a.name.localeCompare(b.name))
    .map((s) => `<tr><td>${escapeHtml(s.name)}</td><td class="num">${creditsOf(s.priceUsdc)}</td></tr>`)
    .join("");
  return {
    PLAN_CARDS: cards, AGENCY_CARD: agency, PACK_CARDS: packs, PRICE_FROM: eur(from, lang),
    PACK_FROM: eur(Math.min(...LICENSE_PLANS.filter((p) => p.kind === "pack").map((p) => p.firstEur)), lang),
    REFUND_DAYS: String(LICENSE_REFUND_DAYS), CREDIT_ROWS: rows, FULLCHECK_CREDITS: String(full), AICHECK_CREDITS: String(ai), KW_CREDITS: String(kw), BUY_URL: escapeHtml(env.DIGISTORE_BUY_URL),
  };
}

/** Partner page: commission per plan at the highest commission rate (computed by Digistore after VAT and fee). */
export function partnerValues(env: Env, pipeline: Pipeline, lang: Lang = "de"): Record<string, string> {
  const rate = LICENSE_MARGIN.affiliateMax;
  const rows = LICENSE_PLANS.map((p) => {
    const price = p.nextEur ?? p.firstEur;
    const per = afterFeesEur(price) * rate;
    const packLabel = lang === "de" ? " (Einmal-Paket)" : " (one-time pack)";
    const month = lang === "de" ? " / Monat" : " / month";
    return `<tr><td>${escapeHtml(p.name[lang])}${p.kind === "pack" ? packLabel : ""}</td><td class="num">${eur(price, lang)}${p.kind === "abo" ? month : ""}</td><td class="num"><strong>${eur(Math.floor(per * 100) / 100, lang)}</strong></td><td class="num">${p.kind === "abo" ? eur(Math.floor(per * 12 * 100) / 100, lang) : "–"}</td></tr>`;
  }).join("");
  const growth = LICENSE_PLANS.find((p) => p.featured) ?? LICENSE_PLANS[0]!;
  const growthYear = Math.floor(afterFeesEur(growth.nextEur ?? growth.firstEur) * rate * 12);
  return {
    ...pricingValues(env, pipeline, lang),
    PARTNER_ROWS: rows,
    PARTNER_RATE: lang === "de" ? `${Math.round(rate * 100)} %` : `${Math.round(rate * 100)}%`,
    PARTNER_EXAMPLE: eur(growthYear, lang),
    PARTNER_EXAMPLE_PLAN: escapeHtml(growth.name[lang]),
    // German partner links land on the German pricing page (via the German pack product); the commission covers both products.
    PRODUCT_ID: lang === "de" && LICENSE_PACK_PRODUCT_ID_DE ? LICENSE_PACK_PRODUCT_ID_DE : LICENSE_PRODUCT_ID,
    AFFILIATE_URL: escapeHtml(env.DIGISTORE_AFFILIATE_URL),
  };
}

/** Website, llms.txt, OpenAPI document and the optional /.well-known/x402 compatibility file. */
export function createSiteRouter(deps: { env: Env; pipeline: Pipeline; network?: string; freeSample?: boolean; freeSampleEligible?: string[]; freeChecksPerDay?: () => number; store?: Store; fetchImpl?: typeof fetch; commerce?: Commerce }): Router {
  const { env, pipeline, network } = deps;
  const router = express.Router();
  const read = (name: string) => readFileSync(new URL(name, PUBLIC_DIR), "utf8");
  const templates = { index: read("index.html"), llms: read("llms.txt"), legal: read("legal.html"), legalDe: read("legal-de.html"), guide: read("quickstart.html"), indexDe: read("index-de.html"), agentur: read("agentur-de.html"), agencies: read("agentur-en.html") };

  // Test/sandbox deployments stay out of search engines; only a mainnet (real money) deployment is indexable.
  const indexable = env.PAYMENT_MODE === "mainnet";

  // Digistore24 trust badge: the only third-party script we allow, and only on the sales and thank-you pages
  // (DE and EN) where Digistore requires it for US approval. Everything else keeps the strict same-origin policy.
  const DS = "https://*.digistore24.com https://www.digistore24.com https://*.digistore24-scripts.com https://www.digistore24-scripts.com";
  const badge = (src: string) => (src ? `<div class="trustbadge"><script src="${escapeHtml(src)}"></script></div>` : "");
  const page = (template: string, type: string, extraValues: () => Record<string, string> = () => ({}), trustBadge?: "sales" | "thanks"): express.RequestHandler => (_req, res) => {
    res.type(type);
    if (!indexable) res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Cache-Control", "public, max-age=300");
    const src = trustBadge === "sales" ? env.DIGISTORE_TRUSTBADGE_SALES_SRC : trustBadge === "thanks" ? env.DIGISTORE_TRUSTBADGE_THANKS_SRC : "";
    // The page loads only its own CSS/JS and makes same-origin requests (plus Digistore's badge where configured).
    res.setHeader(
      "Content-Security-Policy",
      src
        ? `default-src 'none'; style-src 'self' 'unsafe-inline' ${DS}; font-src 'self' ${DS}; script-src 'self' ${DS}; connect-src 'self' ${DS}; img-src 'self' data: ${DS}; frame-src ${DS}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
        : "default-src 'none'; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    );
    res.send(render(template, { ...siteValues(env, pipeline, network), TRUST_BADGE: badge(src), ...extraValues() }));
  };

  router.get(["/", "/index.html"], page(templates.index, "html", () => pricingValues(env, pipeline, "en")));
  router.get(["/de", "/de/", "/index-de.html"], page(templates.indexDe, "html", () => pricingValues(env, pipeline, "de")));
  router.get(["/de/agenturen", "/agenturen", "/agentur-de.html"], page(templates.agentur, "html"));
  router.get(["/agencies", "/agentur-en.html"], page(templates.agencies, "html"));
  router.get("/llms.txt", page(templates.llms, "text/plain; charset=utf-8"));
  router.get("/legal.html", page(templates.legal, "html"));
  router.get("/legal-de.html", page(templates.legalDe, "html"));
  router.get("/quickstart.html", page(templates.guide, "html"));
  router.get(["/connect", "/connect-en.html"], page(read("connect-en.html"), "html"));
  // Simple landing page (TikTok/link-in-bio target): AI answer + Google profile via the free samples.
  // The free-check count follows the live sample limit (it drops automatically when the boost ends).
  const freeChecks = () => ({ FREE_CHECKS: String(deps.freeChecksPerDay?.() ?? 1) });
  router.get(["/ai-check", "/ki-check-en.html"], page(read("ki-check-en.html"), "html", freeChecks));
  router.get(["/de/ki-check", "/ki-check", "/ki-check-de.html"], page(read("ki-check-de.html"), "html", freeChecks));
  router.get(["/de/einrichten", "/connect-de.html"], page(read("connect-de.html"), "html"));
  // Prepaid licenses (Digistore24): pricing page and the customer dashboard (German first; customers buy in EUR).
  router.get(["/de/preise", "/preise", "/preise-de.html"], page(read("preise-de.html"), "html", () => pricingValues(env, pipeline), "sales"));
  // Dashboard: the license key lives only in the browser (sessionStorage, or localStorage if the user asks to stay signed in).
  router.get(["/de/partner", "/partner", "/de/affiliates", "/partner-de.html"], page(read("partner-de.html"), "html", () => partnerValues(env, pipeline)));
  router.get(["/de/konto", "/konto", "/konto-de.html"], page(read("konto-de.html"), "html", () => pricingValues(env, pipeline), "thanks"));
  // English versions (US/UK customers; prices are billed in EUR by Digistore24 until a USD product exists).
  router.get(["/pricing", "/preise-en.html"], page(read("preise-en.html"), "html", () => pricingValues(env, pipeline, "en"), "sales"));
  router.get(["/partners", "/affiliates", "/partner-en.html"], page(read("partner-en.html"), "html", () => partnerValues(env, pipeline, "en")));
  // Thank-you pages (Digistore24 "Dankeseite" URL): delivery steps, Digistore charge note, thank-you badge.
  // Digistore can append the buyer's order language to the thank-you URL; send each buyer to the page in that language.
  // Only fixed local paths are used as targets (no open redirect).
  const thanksLang: express.RequestHandler = (req, res, next) => {
    const raw = [req.query.lang, req.query.language, req.query.sprache].find(v => typeof v === "string");
    const lang = typeof raw === "string" ? raw.toLowerCase().slice(0, 2) : "";
    const isDe = req.path.startsWith("/de/") || req.path === "/danke" || req.path === "/danke-de.html";
    if (lang === "de" && !isDe) return res.redirect(302, "/de/danke");
    if (lang === "en" && isDe) return res.redirect(302, "/thanks");
    next();
  };
  router.get(["/thanks", "/thank-you", "/danke-en.html", "/de/danke", "/danke", "/danke-de.html"], thanksLang);
  router.get(["/de/danke", "/danke", "/danke-de.html"], page(read("danke-de.html"), "html", () => pricingValues(env, pipeline), "thanks"));
  router.get(["/thanks", "/thank-you", "/danke-en.html"], page(read("danke-en.html"), "html", () => pricingValues(env, pipeline, "en"), "thanks"));
  router.get(["/account", "/konto-en.html"], page(read("konto-en.html"), "html", () => pricingValues(env, pipeline, "en"), "thanks"));

  for (const lang of ["en", "de"]) {
    const status = () => ({ TASK_STATUS: ["content-month-plan", "content-plan-shift"].every(id => {
      const service = pipeline.services.find(s => s.id === id);
      return service && pipeline.isEnabled(service);
    }) ? "" : `<p class="note">${lang === "de" ? "Mindestens ein Dienst dieses Beispiels ist derzeit nicht verfügbar. Vor einem Kauf den aktuellen Katalog prüfen." : "At least one service in this example is currently unavailable. Check the current catalog before purchasing."}</p>` });
    router.get([lang === "de" ? "/de/content-planung-beispiel" : "/content-planning-example", `/case-study-${lang}.html`], page(read(`case-study-${lang}.html`), "html", status));
  }

  // Content planner app (EN/DE): form, one approved purchase, plan file, date moves and a printable client report.
  for (const lang of ["en", "de"] as const) {
    const status = () => ({ TASK_STATUS: ["content-month-plan", "content-plan-shift"].every((id) => {
      const service = pipeline.services.find((s) => s.id === id);
      return service && pipeline.isEnabled(service);
    }) ? "" : `<p class="note">${lang === "de" ? "Mindestens ein Dienst des Planers ist derzeit nicht verfügbar. Kein Kauf möglich." : "At least one planner service is currently unavailable. No purchase possible."}</p>` });
    router.get([lang === "de" ? "/de/planer" : "/planner", `/planner-${lang}.html`], page(read(`planner-${lang}.html`), "html", status));
  }

  // Video project planner app (EN/DE): one job from a form, one approved purchase, calendar file and client report.
  for (const lang of ["en", "de"] as const) {
    const service = pipeline.services.find((s) => s.id === "video-project-plan");
    const status = () => ({ TASK_STATUS: service && pipeline.isEnabled(service) ? "" : `<p class="note">${lang === "de" ? "Dieser Dienst ist derzeit nicht verfügbar. Kein Kauf möglich." : "This service is currently unavailable. No purchase possible."}</p>` });
    router.get([lang === "de" ? "/de/projekt-planer" : "/project-planner", `/project-planner-${lang}.html`], page(read(`project-planner-${lang}.html`), "html", status));
  }

  // Focused human entry points. They describe one purchase and never run a data call.
  for (const [slug, germanSlug, serviceId] of [
    ["keyword-research", "keyword-recherche", "keyword-metrics"],
    ["local-visibility", "lokale-sichtbarkeit", "local-market-check"],
    ["content-planning", "content-planung", "content-month-plan"],
  ]) {
    for (const lang of ["en", "de"]) {
      const service = pipeline.services.find((s) => s.id === serviceId);
      if (!service) continue;
      const status = () => ({ TASK_STATUS: pipeline.isEnabled(service) ? "" : `<p class="note">${lang === "de" ? "Dieser Dienst ist derzeit nicht verfügbar. Nicht kaufen; aktuellen Katalog prüfen." : "This service is currently unavailable. Do not purchase; check the current catalog."}</p>` });
      router.get([lang === "de" ? `/de/${germanSlug}` : `/${slug}`, `/task-${slug}-${lang}.html`], page(read(`task-${slug}-${lang}.html`), "html", status));
    }
  }

  // Guide (blog) in English and German: overview and one page per article, built once from src/web/guides/.
  for (const lang of ["en", "de"] as const) {
    const base = GUIDE_PATHS[lang];
    router.get([base, `${base}/`], page(guideIndexTemplate(lang), "html"));
    for (const article of GUIDES[lang]) router.get(`${base}/${article.slug}`, page(guideArticleTemplate(lang, article), "html"));
  }

  // Agent Commerce page (EN/DE): the finance directory. Gift card pages were removed from the site on 2026-12-01.
  const financeCards = () =>
    `<div class="grid">${FINANCE_DIRECTORY.map((e) => `<article class="card"><h3>${escapeHtml(e.name)}</h3><p>${escapeHtml(e.summary)}</p>${e.products.map((p) => `<p><strong>${escapeHtml(p.name)}</strong> · ${escapeHtml(p.regions.join(", "))}<br><span class="fine">${escapeHtml(p.pricing)}</span></p>`).join("")}<div class="meta"><span>${escapeHtml(e.payment.protocol)} · ${escapeHtml(e.payment.assets.join(", "))} · ${escapeHtml(e.payment.networks.join(", "))}</span><span>${escapeHtml(e.regulatory_note)}</span><span><a href="${escapeHtml(e.website)}" rel="nofollow noopener">${escapeHtml(e.website)}</a> · checked ${escapeHtml(e.last_checked)} · no partnership</span></div></article>`).join("")}</div>`;
  for (const lang of ["en", "de"] as const) {
    router.get([lang === "de" ? "/de/finanzen" : "/finance", `/finance-${lang}.html`], page(read(`finance-${lang}.html`), "html", () => ({ FINANCE_CARDS: financeCards() })));
  }

  router.get("/robots.txt", (_req, res) => {
    res
      .type("text/plain")
      .send(indexable ? `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${env.PUBLIC_BASE_URL}/sitemap.xml\n` : `User-agent: *\nDisallow: /\n`);
  });

  router.get("/sitemap.xml", (_req, res) => {
    const paths = ["/", "/de/", "/ai-check", "/de/ki-check", "/de/preise", "/de/partner", "/pricing", "/partners", "/agencies", "/de/agenturen", "/connect", "/de/einrichten", "/quickstart.html", "/status", "/de/status", "/keyword-research", "/de/keyword-recherche", "/local-visibility", "/de/lokale-sichtbarkeit", "/content-planning", "/de/content-planung", "/content-planning-example", "/de/content-planung-beispiel", "/planner", "/de/planer", "/project-planner", "/de/projekt-planer", "/finance", "/de/finanzen", ...guidePaths()];
    if (!indexable) res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Cache-Control", "public, max-age=300");
    res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(path => `<url><loc>${escapeHtml(env.PUBLIC_BASE_URL + path)}</loc></url>`).join("")}</urlset>`);
  });

  router.get("/openapi.json", (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(buildOpenApi({ env, pipeline, network, freeSample: deps.freeSample, giftcards: deps.commerce?.giftcards.enabled }));
  });

  // Lean OpenAPI for license customers (ChatGPT actions): data services + license status, X-License-Key auth.
  router.get("/openapi-license.json", (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(buildLicenseOpenApi(env, pipeline));
  });

  // Status and trust page (EN/DE) plus its JSON. Aggregates only.
  if (deps.store) {
    const store = deps.store;
    const external = env.UPTIMEROBOT_API_KEY ? createExternalUptime({ apiKey: env.UPTIMEROBOT_API_KEY, fetchImpl: deps.fetchImpl }) : null;
    const statusPage = (lang: "en" | "de"): express.RequestHandler => async (_req, res) => {
      res.setHeader("Cache-Control", "public, max-age=60");
      res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
      if (!indexable) res.setHeader("X-Robots-Tag", "noindex, nofollow");
      const v = siteValues(env, pipeline, network);
      const ext = external ? await external.get() : null;
      res.type("html").send(renderStatusPage(buildStatus(store, pipeline), lang, { NAME: v.NAME!, BASE_URL: v.BASE_URL!, CONTACT_EMAIL: v.CONTACT_EMAIL!, PAY_TO_ADDRESS: v.PAY_TO_ADDRESS!, EXTERNAL_STATUS_URL: env.EXTERNAL_STATUS_URL, NETWORK: network }, ext));
    };
    router.get(["/status", "/status.html"], statusPage("en"));
    router.get(["/de/status", "/de/status.html"], statusPage("de"));
    router.get("/status.json", async (_req, res) => {
      res.setHeader("Cache-Control", "public, max-age=60");
      const ext = external ? await external.get() : null;
      res.json({ ...buildStatus(store, pipeline), ...(ext ? { independent: ext } : {}) });
    });
  }

  // Machine-readable business cards for agents and crawlers.
  const cardJson = (build: () => unknown): express.RequestHandler => (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.json(build());
  };
  router.get(["/.well-known/agent.json", "/agent.json"], cardJson(() => agentCard({ env, pipeline, network, freeSampleEligible: deps.freeSampleEligible ?? [] })));
  router.get(["/.well-known/mcp/server-card.json", "/.well-known/mcp.json"], cardJson(() => mcpServerCard(env)));

  // Optional compatibility file (x402scan documents this shape, but its current crawler reads /openapi.json only).
  router.get("/.well-known/x402", (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json({
      version: 1,
      resources: pipeline.services.filter((s) => pipeline.isEnabled(s)).map((s) => `${env.PUBLIC_BASE_URL}${s.route}`),
      instructions: `OpenAPI: ${env.PUBLIC_BASE_URL}/openapi.json · MCP: ${env.PUBLIC_BASE_URL}/mcp · llms.txt: ${env.PUBLIC_BASE_URL}/llms.txt`,
    });
  });

  // Verification files that listing directories ask for. Served only if configured; contents come from the operator's .env.
  const verification: [string, string, string][] = [
    ["/.well-known/402index-verify.txt", env.WELLKNOWN_402INDEX, "text/plain; charset=utf-8"],
    ["/.well-known/mcp-registry-auth", env.WELLKNOWN_MCP_REGISTRY_AUTH, "text/plain; charset=utf-8"],
    ["/.well-known/glama.json", env.WELLKNOWN_GLAMA, "application/json; charset=utf-8"],
    ["/.well-known/x402list.txt", env.WELLKNOWN_X402LIST, "text/plain; charset=utf-8"],
  ];
  for (const [path, value, type] of verification) {
    if (!value) continue;
    router.get(path, (_req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.type(type).send(value);
    });
  }

  router.use(
    express.static(fileURLToPath(PUBLIC_DIR), {
      index: false,
      dotfiles: "deny",
      maxAge: "5m",
      extensions: [],
      // Fonts never change under the same name (see public/fonts/README.txt), so browsers may keep them for a year.
      setHeaders: (res, filePath) => {
        if (/\/fonts\/[^/]+\.(woff2|otf)$/.test(filePath.replaceAll("\\", "/"))) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      },
    }),
  );
  return router;
}
