import type { Env } from "./config/env.js";
import type { Pipeline } from "./services/pipeline.js";
import { inputJsonSchema, toolNameOf } from "./services/common.js";
import { creditsOf, serviceConfig } from "./config/services.js";

/** Public, free description of what we sell. Used by GET /api/v1/services and the MCP list_services tool. */
export function buildCatalog(deps: { env: Env; pipeline: Pipeline; network?: string; freeSample?: Record<string, unknown>; wishlist?: Record<string, unknown> }) {
  const { env, pipeline } = deps;
  return {
    data_source: pipeline.dataSource,
    payments: env.PAYMENT_MODE,
    ...(deps.network ? { network: deps.network, asset: "USDC" } : {}),
    ...(deps.freeSample ? { free_sample: deps.freeSample } : {}),
    ...(deps.wishlist ? { wishlist: deps.wishlist } : {}),
    services: pipeline.services.map((s) => ({
      id: s.id,
      name: s.name,
      category: serviceConfig(s.id).category ?? "data",
      supports_language: Object.prototype.hasOwnProperty.call(inputJsonSchema(s.inputSchema).properties ?? {}, "language"),
      summary: s.summary,
      method: "POST",
      path: s.route,
      mcp_tool: toolNameOf(s.id),
      price_usdc: s.priceUsdc,
      license_credits: creditsOf(s.priceUsdc),
      enabled: pipeline.isEnabled(s),
      data_source: s.executeLocal ? "local" : pipeline.dataSource,
      max_inputs: s.limits.maxInputs,
      max_results: s.limits.maxResults,
      ...(s.notice ? { notice: s.notice } : {}),
      ...(deps.freeSample ? { free_sample: ((deps.freeSample.per_service_eligible as string[] | undefined) ?? []).includes(s.id) } : {}),
      example_request: s.example,
    })),
  };
}
