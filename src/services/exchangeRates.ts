import { z } from "zod";
import { FREE_SOURCES, serviceConfig } from "../config/services.js";
import { DataForSeoError } from "../dataforseo/client.js";
import { arr, obj, str } from "./common.js";
import { getBytes } from "./shootLocationCheck.js";
import type { ServiceDefinition } from "./types.js";

/** ECB euro foreign exchange reference rates (about 30 currencies, published on TARGET working days around 16:00 CET). One GET after payment. */
const cfg = serviceConfig("exchange-rates");
const ccy = z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "currency must be a 3-letter ISO code such as USD");
const inputSchema = z.strictObject({
  base: ccy.default("EUR").describe("Base currency (ISO code), default EUR."),
  symbols: z.array(ccy).max(40).optional().describe("Currencies to return, e.g. [\"USD\",\"CHF\"]. Default all."),
  amount: z.number().positive().max(1e12).optional().describe("Optional amount in the base currency to convert."),
});
type Input = z.output<typeof inputSchema>;

/** Parse the ECB daily XML: one date and currency/rate pairs against EUR. */
export function parseEcb(xml: string): { date: string; rates: Record<string, number> } {
  const date = /<Cube time=['"](\d{4}-\d{2}-\d{2})['"]/.exec(xml)?.[1];
  const rates: Record<string, number> = { EUR: 1 };
  for (const m of xml.matchAll(/<Cube currency=['"]([A-Z]{3})['"] rate=['"]([0-9.]+)['"]\s*\/>/g)) { const r = Number(m[2]); if (Number.isFinite(r) && r > 0) rates[m[1]!] = r; }
  if (!date || Object.keys(rates).length < 10) throw new DataForSeoError("Unexpected ECB response", "bad_response");
  return { date, rates };
}

const round = (n: number) => Number(n.toPrecision(8));
export function convert(i: Input, ecb: { date: string; rates: Record<string, number> }, simulated: boolean) {
  const baseRate = ecb.rates[i.base];
  if (!baseRate) throw new DataForSeoError(`Base currency ${i.base} is not in today's ECB list`, "bad_request");
  const wanted = (i.symbols?.length ? i.symbols : Object.keys(ecb.rates)).filter((c) => c !== i.base);
  const rates: Record<string, number> = {};
  const missing: string[] = [];
  for (const c of wanted) { const r = ecb.rates[c]; if (r) rates[c] = round(r / baseRate); else missing.push(c); }
  return {
    simulated, date: ecb.date, base: i.base, rates, missing,
    ...(i.amount !== undefined ? { amount: i.amount, converted: Object.fromEntries(Object.entries(rates).map(([c, r]) => [c, round(i.amount! * r)])) } : {}),
    source: "European Central Bank (ECB), euro foreign exchange reference rates",
    note: "Reference rates for information only, not transaction rates. Cross rates are calculated via EUR. Updated on TARGET working days around 16:00 CET.",
  };
}

export const SIMULATED_ECB = `<gesmes:Envelope><Cube><Cube time='2026-12-01'><Cube currency='USD' rate='1.0812'/><Cube currency='JPY' rate='161.20'/><Cube currency='GBP' rate='0.8441'/><Cube currency='CHF' rate='0.9387'/><Cube currency='SEK' rate='11.402'/><Cube currency='NOK' rate='11.705'/><Cube currency='DKK' rate='7.4593'/><Cube currency='PLN' rate='4.2950'/><Cube currency='CZK' rate='25.012'/><Cube currency='HUF' rate='396.55'/><Cube currency='AUD' rate='1.6410'/><Cube currency='CAD' rate='1.4980'/></Cube></Cube></gesmes:Envelope>`;

export function createExchangeRates(fetchImpl: typeof fetch = fetch): ServiceDefinition<Input, ReturnType<typeof convert>> {
  return {
    id: cfg.id, name: cfg.name, route: cfg.route, priceUsdc: cfg.priceUsdc, enabled: cfg.enabled,
    cacheTtlSeconds: cfg.cacheTtlSeconds, limits: { maxInputs: cfg.maxInputs, maxResults: cfg.maxResults },
    upstream: { endpoint: cfg.dataforseoEndpoint, maxCostUsd: cfg.maxUpstreamCostUsd },
    summary: "Official ECB euro reference exchange rates (about 30 currencies) for today, with any base currency and an optional amount to convert. One request to the European Central Bank.",
    notice: "Reference rates for information only, not transaction rates. Sandbox results are simulated.",
    inputSchema, estimateCostUsd: () => 0, buildRequest: (i) => [i],
    // Fixture/replay shape: { ecb_xml }
    mapResult: (task, i) => convert(i, parseEcb(str(obj(arr(task.result)[0]).ecb_xml) ?? ""), true),
    executeRemote: async (i, mode) => convert(i, parseEcb(mode === "sandbox" ? SIMULATED_ECB : (await getBytes(new URL(FREE_SOURCES.ecbDaily), "application/xml,text/xml", fetchImpl)).toString("utf8")), mode === "sandbox"),
    example: { base: "EUR", symbols: ["USD", "CHF", "GBP"], amount: 100 },
    outputExample: convert({ base: "EUR", symbols: ["USD", "CHF", "GBP"], amount: 100 }, parseEcb(SIMULATED_ECB), true),
  };
}
export const exchangeRates = createExchangeRates();
