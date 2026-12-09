import { describe, expect, it } from "vitest";
import { buildTestApp } from "./helpers.js";
import { routedUpstream, start } from "./x402helpers.js";
import { GUIDE_PATHS, GUIDES, type GuideLang } from "../src/web/guides/index.js";

const ENV = { CONTACT_EMAIL: "info@example.com" };
const LANGS: GuideLang[] = ["en", "de"];
const ldBlocks = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map((m) => JSON.parse(m[1]!));

describe("Guide / Ratgeber (EN and DE)", () => {
  it("both languages have the same articles, paired by id, with unique slugs", () => {
    expect(GUIDES.en.map((a) => a.id).sort()).toEqual(GUIDES.de.map((a) => a.id).sort());
    for (const lang of LANGS) expect(new Set(GUIDES[lang].map((a) => a.slug)).size).toBe(GUIDES[lang].length);
  });

  it("serves both overviews with every article, hreflang to each other, valid JSON-LD and the strict page policy", async () => {
    const { app } = buildTestApp({ fetchImpl: routedUpstream([]).impl, env: ENV });
    const base = await start(app);
    for (const lang of LANGS) {
      const path = GUIDE_PATHS[lang];
      const res = await fetch(base + path);
      expect(res.status, path).toBe(200);
      expect(res.headers.get("content-security-policy")).toContain("script-src 'self'");
      const html = await res.text();
      expect(html).toContain(`<html lang="${lang}">`);
      expect(html).not.toMatch(/\{\{[A-Z_]+\}\}/);
      expect(html.match(/<h1>/g)).toHaveLength(1);
      for (const a of GUIDES[lang]) expect(html).toContain(`href="${path}/${a.slug}"`);
      expect(html).toContain(`href="${path}" aria-current="page"`);
      expect(html).toMatch(new RegExp(`hreflang="${lang === "en" ? "de" : "en"}" href="[^"]+${GUIDE_PATHS[lang === "en" ? "de" : "en"]}"`));
      expect(ldBlocks(html)[0]["@graph"][0]["@type"]).toBe("CollectionPage");
      expect((await fetch(base + path + "/")).status).toBe(200);
    }
  });

  it("every article has one H1, canonical and hreflang twin, snippet-sized title and description, Article data and working internal links", async () => {
    const { app } = buildTestApp({ fetchImpl: routedUpstream([]).impl, env: ENV });
    const base = await start(app);
    const internal = new Set<string>();
    for (const lang of LANGS) {
      const twinLang: GuideLang = lang === "en" ? "de" : "en";
      for (const a of GUIDES[lang]) {
        const path = `${GUIDE_PATHS[lang]}/${a.slug}`;
        const twin = GUIDES[twinLang].find((o) => o.id === a.id)!;
        const res = await fetch(base + path);
        expect(res.status, path).toBe(200);
        const html = await res.text();
        expect(html, path).not.toMatch(/\{\{[A-Z_]+\}\}/);
        expect(html, path).toContain(`<html lang="${lang}">`);
        expect(html.match(/<h1>/g), path).toHaveLength(1);
        expect(html, path).toMatch(new RegExp(`<link rel="canonical" href="https?://[^"]+${path}">`));
        expect(html, path).toMatch(new RegExp(`hreflang="${twinLang}" href="https?://[^"]+${GUIDE_PATHS[twinLang]}/${twin.slug}"`));
        expect(html, path).toContain(`class="lang" href="${GUIDE_PATHS[twinLang]}/${twin.slug}"`);
        expect(a.h1, path).toContain(":");
        expect(a.title.length, path).toBeLessThanOrEqual(62);
        expect(a.description.length, path).toBeGreaterThanOrEqual(110);
        expect(a.description.length, path).toBeLessThanOrEqual(160);
        // Only the JSON-LD data block may be an inline script.
        expect(html, path).not.toMatch(/<script(?![^>]*(?:src=|type="application\/ld\+json"))/);
        const graph = ldBlocks(html)[0]["@graph"];
        expect(graph[0]).toMatchObject({ "@type": "Article", headline: a.h1, datePublished: a.published, inLanguage: lang });
        expect(graph[1]["@type"]).toBe("BreadcrumbList");
        // Articles link within their own language only.
        for (const m of a.body.matchAll(/href="(\/[^"#]*)/g)) expect(m[1]!.startsWith(GUIDE_PATHS[lang] + "/"), `${path} -> ${m[1]}`).toBe(true);
        for (const m of html.matchAll(/href="(\/[^"#]*)/g)) internal.add(m[1]!);
        // Contents list: one entry per section heading, each pointing at a unique id on the page.
        const ids = [...html.matchAll(/<h2 id="([^"]+)"/g)].map((m) => m[1]!);
        const tocLinks = [...(html.match(/<nav class="toc"[\s\S]*?<\/nav>/)?.[0] ?? "").matchAll(/href="#([^"]+)"/g)].map((m) => m[1]!);
        expect(ids.length, path).toBe((a.body.match(/<h2>/g) ?? []).length);
        expect(new Set(ids).size, path).toBe(ids.length);
        expect(tocLinks, path).toEqual(ids);
      }
    }
    for (const href of internal) expect((await fetch(base + href)).status, href).toBe(200);
  });

  it("is listed in the sitemap, unknown articles are 404, and the brand cannot break out of the JSON-LD block", async () => {
    const { app } = buildTestApp({ fetchImpl: routedUpstream([]).impl, env: { ...ENV, SITE_BRAND: 'A </script><b>"x"' } });
    const base = await start(app);
    const sitemap = await (await fetch(base + "/sitemap.xml")).text();
    for (const lang of LANGS) {
      expect(sitemap).toContain(`${GUIDE_PATHS[lang]}</loc>`);
      for (const a of GUIDES[lang]) expect(sitemap).toContain(`${GUIDE_PATHS[lang]}/${a.slug}</loc>`);
      expect((await fetch(base + GUIDE_PATHS[lang] + "/does-not-exist")).status).toBe(404);
      const html = await (await fetch(base + `${GUIDE_PATHS[lang]}/${GUIDES[lang][0]!.slug}`)).text();
      expect(html).not.toContain("</script><b>");
      expect(ldBlocks(html)).toHaveLength(1);
    }
  });
});
