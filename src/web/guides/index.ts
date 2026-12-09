// Guide (blog) in German and English: one overview page and one page per article per language.
// Pages are built once as templates ({{BASE_URL}}, {{NAME}}, ... are filled by the site renderer).

import { siteFooterTemplate, siteHeader } from "../statusPage.js";
import { GUIDES_DE } from "./de.js";
import { GUIDES_EN } from "./en.js";

export type GuideLang = "de" | "en";

export interface GuideArticle {
  /** Language-neutral key that pairs the German and English version (hreflang). */
  id: string;
  slug: string;
  /** Full <title> (guide pages carry no brand suffix, so Google shows it uncut); about 60 characters at most. */
  title: string;
  /** Meta description, about 110–160 characters. */
  description: string;
  /** Main heading; the part before the first colon is the short name used on cards and in breadcrumbs. */
  h1: string;
  lead: string;
  /** Short teaser for the overview cards. */
  teaser: string;
  /** Main search terms this article is written for (documentation only, not rendered). */
  keywords: string[];
  published: string;
  updated: string;
  /** Article body (trusted, hand-written HTML). */
  body: string;
  cta: { title: string; text: string; href: string; label: string };
}

export const GUIDE_PATHS: Record<GuideLang, string> = { de: "/de/ratgeber", en: "/guides" };
export const GUIDES: Record<GuideLang, GuideArticle[]> = { de: GUIDES_DE, en: GUIDES_EN };

const T = {
  de: {
    home: "/de/", homeName: "Start", section: "Ratgeber", locale: "de_DE", other: { href: "/", label: "EN" }, crumbsLabel: "Brotkrümel",
    indexTitle: "Ratgeber: SEO und KI-Sichtbarkeit für kleine Betriebe",
    indexDescription: "Verständliche Anleitungen zu SEO, lokaler Suche, KI-Sichtbarkeit und Content-Planung für Handwerker, Selbstständige und kleine Betriebe.",
    indexH1: "Bei Google und in der KI gefunden werden",
    indexLead: "Verständliche Anleitungen für Handwerker, Selbstständige und kleine Betriebe. Ohne Fachchinesisch, mit Schritten, die du selbst umsetzen kannst.",
    all: "Alle Artikel", more: "Weitere Artikel", allLink: "Alle Artikel im Ratgeber →", read: "Weiterlesen →", minutes: (n: number) => `${n} Min. Lesezeit`, asOf: "Stand", tool: "Werkzeug",
    toc: "Inhalt", by: "Von", count: (n: number) => `${n} Artikel`,
    direct: "Lieber direkt prüfen?", directText: "Der KI-Check zeigt in weniger als einer Minute, ob Googles KI-Modus deinen Betrieb nennt. Einmal pro Tag kostenlos, ohne Anmeldung.",
    directCta: ["/de/ki-check", "Kostenlosen KI-Check starten"], pricing: ["/de/preise", "Pakete und Preise"],
    date: (iso: string) => { const [y, m, d] = iso.split("-"); return `${Number(d)}.${Number(m)}.${y}`; },
  },
  en: {
    home: "/", homeName: "Home", section: "Guides", locale: "en_US", other: { href: "/de/", label: "DE" }, crumbsLabel: "Breadcrumb",
    indexTitle: "Guides: SEO and AI Visibility for Small Businesses",
    indexDescription: "Plain-English guides to SEO, local search, AI visibility and content planning for tradespeople, freelancers and small businesses.",
    indexH1: "Get found on Google and by AI",
    indexLead: "Practical guides for tradespeople, freelancers and small businesses. No jargon, just steps you can take yourself.",
    all: "All articles", more: "More articles", allLink: "All guides →", read: "Read more →", minutes: (n: number) => `${n} min read`, asOf: "Updated", tool: "Tool",
    toc: "Contents", by: "By", count: (n: number) => `${n} articles`,
    direct: "Rather check right away?", directText: "The AI check shows in under a minute whether Google's AI Mode names your business. Free once a day, no sign-up, currently for Germany, Austria and Switzerland.",
    directCta: ["/ai-check", "Start the free AI check"], pricing: ["/pricing", "Plans and pricing"],
    date: (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
  },
} as const;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** JSON for a <script type="application/ld+json"> block: "<" is escaped so no text can close the element. */
const ldJson = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");
const words = (html: string) => html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
export const readingMinutes = (a: GuideArticle) => Math.max(1, Math.round(words(a.body) / 200));
const shortName = (a: GuideArticle) => a.h1.split(":")[0]!;
const articlePath = (lang: GuideLang, a: GuideArticle) => `${GUIDE_PATHS[lang]}/${a.slug}`;
const other = (lang: GuideLang): GuideLang => (lang === "de" ? "en" : "de");

function layout(lang: GuideLang, opts: { title: string; description: string; path: string; altPath?: string; ld: unknown; body: string; ogType: string }): string {
  const t = T[lang];
  const alt = opts.altPath
    ? `<link rel="alternate" hreflang="${lang}" href="{{BASE_URL}}${opts.path}"><link rel="alternate" hreflang="${other(lang)}" href="{{BASE_URL}}${opts.altPath}"><link rel="alternate" hreflang="x-default" href="{{BASE_URL}}${lang === "en" ? opts.path : opts.altPath}">`
    : "";
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(opts.title)}</title>
<meta name="description" content="${esc(opts.description)}">
<link rel="canonical" href="{{BASE_URL}}${opts.path}">${alt}
<meta property="og:type" content="${opts.ogType}"><meta property="og:title" content="${esc(opts.title)}"><meta property="og:description" content="${esc(opts.description)}"><meta property="og:url" content="{{BASE_URL}}${opts.path}"><meta property="og:locale" content="${t.locale}"><meta property="og:image" content="{{BASE_URL}}/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/icon.png" type="image/png" sizes="256x256"><link rel="apple-touch-icon" href="/icon.png"><link rel="stylesheet" href="/style.css"><meta name="color-scheme" content="light">
<script type="application/ld+json">${ldJson(opts.ld)}</script></head>
<body class="guide-page">${siteHeader(lang, t.home, { href: opts.altPath ?? t.other.href, label: t.other.label }, GUIDE_PATHS[lang])}
<main>${opts.body}</main>
${siteFooterTemplate(lang)}<script src="/nav.js" defer></script>
</body></html>`;
}

const num = (a: GuideArticle, lang: GuideLang) => String(GUIDES[lang].findIndex((o) => o.id === a.id) + 1).padStart(2, "0");
const card = (lang: GuideLang, a: GuideArticle) =>
  `<article class="card guide-card"><p class="guide-card-meta"><span class="guide-num">${num(a, lang)}</span><span>${T[lang].minutes(readingMinutes(a))}</span></p><h3><a href="${articlePath(lang, a)}">${esc(shortName(a))}</a></h3><p>${esc(a.teaser)}</p><a class="more" href="${articlePath(lang, a)}" aria-hidden="true" tabindex="-1">${T[lang].read}</a></article>`;

/** Heading text without tags; entities stay encoded, so the result is still safe (trusted) HTML. */
const stripTags = (html: string) => html.replace(/<[^>]+>/g, "").trim();
const slugify = (s: string) =>
  s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "abschnitt";

/** Gives every plain <h2> in a (trusted) article body a stable id and returns the table of contents (text as trusted HTML). */
export function withAnchors(body: string): { html: string; toc: { id: string; text: string }[] } {
  const toc: { id: string; text: string }[] = [];
  const seen = new Set<string>();
  const html = body.replace(/<h2>([\s\S]*?)<\/h2>/g, (_m, inner: string) => {
    const text = stripTags(inner);
    const base = slugify(text.replace(/&[a-z0-9#]+;/gi, " "));
    let id = base;
    for (let i = 2; seen.has(id); i++) id = `${base}-${i}`;
    seen.add(id);
    toc.push({ id, text });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html, toc };
}

const publisher = (lang: GuideLang) => ({ "@type": "Organization", name: "{{NAME}}", url: `{{BASE_URL}}${T[lang].home}`, logo: { "@type": "ImageObject", url: "{{BASE_URL}}/icon.png" } });
const crumbs = (items: [string, string][]) => ({ "@type": "BreadcrumbList", itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `{{BASE_URL}}${path}` })) });

/** Overview page template (/de/ratgeber, /guides). */
export function guideIndexTemplate(lang: GuideLang): string {
  const t = T[lang];
  const path = GUIDE_PATHS[lang];
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": `{{BASE_URL}}${path}#page`, name: t.indexTitle, description: t.indexDescription, inLanguage: lang, url: `{{BASE_URL}}${path}`, isPartOf: { "@id": "{{BASE_URL}}/#website" },
        hasPart: GUIDES[lang].map((a) => ({ "@type": "Article", headline: a.h1, url: `{{BASE_URL}}${articlePath(lang, a)}` })) },
      crumbs([[t.homeName, t.home], [t.section, path]]),
    ],
  };
  const body = `<section class="hero wrap guide-hero"><p class="eyebrow">${t.section}</p><h1>${esc(t.indexH1)}</h1><p class="lead">${esc(t.indexLead)}</p></section>
<section class="wrap guide-index"><div class="guide-index-head"><h2>${t.all}</h2><p>${t.count(GUIDES[lang].length)}</p></div><div class="offer-grid three guide-list">${GUIDES[lang].map((a) => card(lang, a)).join("")}</div>
<aside class="guide-cta"><div><h2>${esc(t.direct)}</h2><p>${esc(t.directText)}</p></div><div class="guide-cta-actions"><a class="btn primary" href="${t.directCta[0]}">${esc(t.directCta[1])}</a><a class="btn ghost" href="${t.pricing[0]}">${esc(t.pricing[1])}</a></div></aside></section>`;
  return layout(lang, { title: t.indexTitle, description: t.indexDescription, path, altPath: GUIDE_PATHS[other(lang)], ld, body, ogType: "website" });
}

/** Article page template (/de/ratgeber/<slug>, /guides/<slug>). */
export function guideArticleTemplate(lang: GuideLang, a: GuideArticle): string {
  const t = T[lang];
  const path = articlePath(lang, a);
  const twin = GUIDES[other(lang)].find((o) => o.id === a.id);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", "@id": `{{BASE_URL}}${path}#article`, headline: a.h1, description: a.description, inLanguage: lang, datePublished: a.published, dateModified: a.updated, mainEntityOfPage: `{{BASE_URL}}${path}`, image: "{{BASE_URL}}/og-image.png", author: publisher(lang), publisher: publisher(lang), isPartOf: { "@id": "{{BASE_URL}}/#website" } },
      crumbs([[t.homeName, t.home], [t.section, GUIDE_PATHS[lang]], [shortName(a), path]]),
    ],
  };
  const others = GUIDES[lang].filter((o) => o.slug !== a.slug).slice(0, 3);
  const { html, toc } = withAnchors(a.body);
  const tocNav = toc.length > 2
    ? `<nav class="toc" aria-label="${t.toc}"><p class="toc-title">${t.toc}</p><ol>${toc.map((h) => `<li><a href="#${h.id}">${h.text}</a></li>`).join("")}</ol></nav>`
    : "";
  const body = `<section class="hero wrap guide-hero"><nav class="crumbs" aria-label="${t.crumbsLabel}"><a href="${t.home}">${t.homeName}</a><span aria-hidden="true">/</span><a href="${GUIDE_PATHS[lang]}">${t.section}</a></nav><h1>${esc(a.h1)}</h1><p class="lead">${esc(a.lead)}</p><ul class="guide-meta"><li>${t.minutes(readingMinutes(a))}</li><li>${t.asOf} <time datetime="${a.updated}">${t.date(a.updated)}</time></li><li>${t.by} {{NAME}}</li></ul></section>
<div class="wrap guide-layout${tocNav ? "" : " no-toc"}">${tocNav}<article class="prose">${html}
<aside class="guide-cta" aria-label="${t.tool}"><div><p class="guide-cta-kicker">${t.tool}</p><h2>${esc(a.cta.title)}</h2><p>${esc(a.cta.text)}</p></div><div class="guide-cta-actions"><a class="btn primary" href="${a.cta.href}">${esc(a.cta.label)}</a></div></aside>
</article></div>
<section class="wrap guide-more"><div class="guide-index-head"><h2>${t.more}</h2><p><a href="${GUIDE_PATHS[lang]}">${t.allLink}</a></p></div><div class="offer-grid three guide-list">${others.map((o) => card(lang, o)).join("")}</div></section>`;
  return layout(lang, { title: a.title, description: a.description, path, altPath: twin ? articlePath(other(lang), twin) : undefined, ld, body, ogType: "article" });
}

/** Every guide URL (overview pages and articles, both languages) for the sitemap. */
export const guidePaths = (): string[] =>
  (["en", "de"] as const).flatMap((lang) => [GUIDE_PATHS[lang], ...GUIDES[lang].map((a) => articlePath(lang, a))]);
