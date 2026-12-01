import { z } from "zod";
import { FREE_SOURCES, serviceConfig } from "../config/services.js";
import { DataForSeoError } from "../dataforseo/client.js";
import { arr, obj } from "./common.js";
import { getBytes } from "./shootLocationCheck.js";
import type { ServiceDefinition } from "./types.js";

/** EU VAT number check against the European Commission's VIES service. One GET after payment. */
const cfg = serviceConfig("vat-check");
const EU = ["AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "EL", "ES", "FI", "FR", "HR", "HU", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO", "SE", "SI", "SK", "XI"] as const;
const inputSchema = z.strictObject({
  vat_number: z.string().trim().max(20).transform((s) => s.toUpperCase().replace(/[\s.\-]/g, "").replace(/^GR/, "EL"))
    .refine((s) => /^[A-Z]{2}[0-9A-Z+*]{2,13}$/.test(s) && (EU as readonly string[]).includes(s.slice(0, 2)), "vat_number must start with an EU country code, e.g. DE123456789 or ATU12345678")
    .describe("EU VAT identification number with country prefix, e.g. DE314196886 or ATU12345678. Spaces and dots are ignored."),
});
type Input = z.output<typeof inputSchema>;

const field = (v: unknown) => (typeof v === "string" && v.trim() && v.trim() !== "---" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 300) : null);
export function mapVies(raw: Record<string, unknown>, i: Input, simulated: boolean) {
  if (typeof raw.isValid !== "boolean") {
    const err = typeof raw.userError === "string" ? raw.userError : "unknown";
    throw new DataForSeoError(`VIES unavailable (${err.slice(0, 60)})`, "upstream_unavailable");
  }
  return {
    simulated, vat_number: i.vat_number, country_code: i.vat_number.slice(0, 2), valid: raw.isValid,
    name: field(raw.name), address: field(raw.address), checked_at: typeof raw.requestDate === "string" ? raw.requestDate.slice(0, 40) : null,
    source: "European Commission, VIES VAT number validation",
    note: "Valid means the number is registered for intra-EU trade today. Some countries (e.g. Germany) never return name and address. No legal confirmation (qualified check) for invoices.",
  };
}

export function createVatCheck(fetchImpl: typeof fetch = fetch): ServiceDefinition<Input, ReturnType<typeof mapVies>> {
  return {
    id: cfg.id, name: cfg.name, route: cfg.route, priceUsdc: cfg.priceUsdc, enabled: cfg.enabled,
    cacheTtlSeconds: cfg.cacheTtlSeconds, limits: { maxInputs: cfg.maxInputs, maxResults: cfg.maxResults },
    upstream: { endpoint: cfg.dataforseoEndpoint, maxCostUsd: cfg.maxUpstreamCostUsd },
    summary: "Check an EU VAT number (USt-IdNr.) with the European Commission's VIES service: valid or not, plus company name and address where the member state publishes them. For B2B invoicing and supplier checks.",
    notice: "Name and address come from national tax registers and may be personal data of sole traders: use them only for the business check. Not a qualified confirmation. Sandbox results are simulated.",
    inputSchema, estimateCostUsd: () => 0, buildRequest: (i) => [i],
    // Fixture/replay shape: one VIES JSON object as the task result.
    mapResult: (task, i) => mapVies(obj(arr(task.result)[0]), i, true),
    executeRemote: async (i, mode) => {
      if (mode === "sandbox") return mapVies({ isValid: true, requestDate: "2026-12-01T10:00:00.000Z", name: "---", address: "---" }, i, true);
      const url = new URL(`${FREE_SOURCES.vies}/${encodeURIComponent(i.vat_number.slice(0, 2))}/vat/${encodeURIComponent(i.vat_number.slice(2))}`);
      let raw: Record<string, unknown>;
      try { raw = obj(JSON.parse((await getBytes(url, "application/json", fetchImpl)).toString("utf8"))); }
      catch (e) { if (e instanceof DataForSeoError) throw e; throw new DataForSeoError("Invalid VIES response", "bad_response"); }
      return mapVies(raw, i, false);
    },
    example: { vat_number: "DE314196886" },
    outputExample: mapVies({ isValid: true, requestDate: "2026-12-01T10:00:00.000Z", name: "---", address: "---" }, { vat_number: "DE314196886" }, true),
  };
}
export const vatCheck = createVatCheck();
