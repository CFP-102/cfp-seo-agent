import { describe, expect, it } from "vitest";
import { CostGuard } from "../src/lib/costGuard.js";
import { Store } from "../src/lib/store.js";
import { createFreeSample } from "../src/freeSample.js";
import { Pipeline } from "../src/services/pipeline.js";
import { SERVICES } from "../src/services/index.js";
import { buildTestApp, fakeFetch, fixture } from "./helpers.js";
import { start } from "./x402helpers.js";

// 2026-12-10: several free AI checks per client and day (10 until year end, then 3), still with one shared daily cap.
describe("free samples per client and day", () => {
  function setup(now: { t: Date }, perClient: number, boost?: { limit: number; perClient: number; until: Date }, dailyLimit = 100) {
    const store = new Store(":memory:");
    const guard = new CostGuard(store, { dailyUsd: 5, monthlyUsd: 100, countSpend: true });
    let calls = 0;
    const dfs = { mode: "live" as const, post: async () => (calls++, { task: fixture("ai-chatgpt-llm-scraper.json").tasks[0], costUsd: 0.004 }) };
    const pipeline = new Pipeline({ store, guard, dfs, services: SERVICES });
    const fs = createFreeSample({ store, pipeline, dailyLimit, perClient, boost, now: () => now.t });
    // A different prompt each time, so no answer comes from the cache.
    let n = 0;
    const run = (ip: string) => fs.runService(ip, "chatgpt-answer", { prompt: `Welche Bäckerei Nummer ${++n}?`, location_code: 2276, language_code: "de" });
    return { store, fs, run, calls: () => calls };
  }

  it("allows the boost count per client until the boost ends, then the normal count", async () => {
    const now = { t: new Date("2026-12-31T10:00:00Z") };
    const { store, fs, run, calls } = setup(now, 3, { limit: 300, perClient: 10, until: new Date("2026-12-31T23:00:00Z") });
    try {
      expect(fs.perClient()).toBe(10);
      for (let i = 0; i < 10; i++) expect((await run("192.0.2.1")).status).toBe(200);
      const refused = await run("192.0.2.1");
      expect(refused.status).toBe(429);
      expect(refused.body).toMatchObject({ error: "sample_used" });
      expect(String(refused.body.message)).toContain("10 per day");
      expect((await run("192.0.2.2")).status).toBe(200); // other clients are counted separately
      expect(calls()).toBe(11);
      expect(fs.info().per_client_per_day).toBe(10);

      now.t = new Date("2027-01-01T08:00:00Z"); // new UTC day, boost over
      expect(fs.perClient()).toBe(3);
      for (let i = 0; i < 3; i++) expect((await run("192.0.2.1")).status).toBe(200);
      expect((await run("192.0.2.1")).status).toBe(429);
      expect(fs.info().per_client_per_day).toBe(3);
    } finally { store.close(); }
  });

  it("the shared daily cap still stops everyone, however many per client are allowed", async () => {
    const now = { t: new Date("2027-02-01T10:00:00Z") };
    const { store, run, calls } = setup(now, 3, undefined, 4);
    try {
      for (let i = 0; i < 3; i++) expect((await run("192.0.2.1")).status).toBe(200);
      expect((await run("192.0.2.2")).status).toBe(200);
      const out = await run("192.0.2.3");
      expect(out.status).toBe(429);
      expect(out.body).toMatchObject({ error: "sample_exhausted" });
      expect(calls()).toBe(4);
    } finally { store.close(); }
  });

  it("defaults to one sample per client and day when nothing is configured", async () => {
    const now = { t: new Date("2027-02-01T10:00:00Z") };
    const store = new Store(":memory:");
    try {
      const guard = new CostGuard(store, { dailyUsd: 5, monthlyUsd: 100, countSpend: true });
      const pipeline = new Pipeline({ store, guard, dfs: { mode: "live" as const, post: async () => ({ task: fixture("ai-chatgpt-llm-scraper.json").tasks[0], costUsd: 0.004 }) }, services: SERVICES });
      const fs = createFreeSample({ store, pipeline, dailyLimit: 10, now: () => now.t });
      expect(fs.perClient()).toBe(1);
      expect((await fs.runService("192.0.2.1", "chatgpt-answer", { prompt: "Welche Bäckerei eins?", location_code: 2276, language_code: "de" })).status).toBe(200);
      expect((await fs.runService("192.0.2.1", "chatgpt-answer", { prompt: "Welche Bäckerei zwei?", location_code: 2276, language_code: "de" })).status).toBe(429);
    } finally { store.close(); }
  });

  it("the AI check page and the catalog show the configured count", async () => {
    const env = {
      FREE_SAMPLE_DAILY_LIMIT: "300", FREE_SAMPLE_PER_CLIENT: "3",
      FREE_SAMPLE_BOOST_LIMIT: "300", FREE_SAMPLE_BOOST_PER_CLIENT: "10", FREE_SAMPLE_BOOST_UNTIL: "2999-01-01T00:00:00Z",
    };
    const { app } = buildTestApp({ fetchImpl: fakeFetch(fixture("serp-google-ai-mode.json")).impl, env });
    const base = await start(app);
    expect(await (await fetch(base + "/de/ki-check")).text()).toContain("Bis zu 10-mal am Tag kostenlos");
    expect(await (await fetch(base + "/ai-check")).text()).toContain("Free up to 10 times a day");
    expect((await (await fetch(base + "/api/v1/services")).json()).free_sample.per_client_per_day).toBe(10);

    const after = buildTestApp({ fetchImpl: fakeFetch(fixture("serp-google-ai-mode.json")).impl, env: { ...env, FREE_SAMPLE_BOOST_UNTIL: "2020-01-01T00:00:00Z" } });
    const base2 = await start(after.app);
    expect(await (await fetch(base2 + "/de/ki-check")).text()).toContain("Bis zu 3-mal am Tag kostenlos");
  });
});
