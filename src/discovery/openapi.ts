import type { Env } from "../config/env.js";
import { inputJsonSchema, toolNameOf } from "../services/common.js";
import type { Pipeline } from "../services/pipeline.js";
import type { ServiceDefinition } from "../services/types.js";

export const API_VERSION = "0.2.0";

export interface OpenApiDeps {
  /** True when the free sample route is active. */
  freeSample?: boolean;
  env: Env;
  pipeline: Pipeline;
  /** CAIP-2 network of the payment gate, e.g. eip155:8453. Absent in sandbox development mode. */
  network?: string;
  /** True when the gift card module is switched on (its paths are listed only then). */
  giftcards?: boolean;
}

const camel = (id: string) => id.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

/** Price metadata in the format payment directories read from OpenAPI (see docs/MARKETPLACES.md). */
function paymentInfo(s: ServiceDefinition) {
  return { price: { mode: "fixed", currency: "USD", amount: Number(s.priceUsdc).toFixed(6) }, protocols: [{ x402: {} }] };
}

const errorResponse = (description: string) => ({
  description,
  content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
});

export function buildOpenApi({ env, pipeline, network, freeSample, giftcards }: OpenApiDeps): Record<string, unknown> {
  const paid = Boolean(network);
  const proofs = env.OWNERSHIP_PROOFS.split(",").map((p) => p.trim()).filter(Boolean);
  const services = pipeline.services.filter((s) => pipeline.isEnabled(s));

  const payDescription = paid
    ? `Payment: x402 v2, USDC on ${network}. Send the request without payment to receive HTTP 402 with a PAYMENT-REQUIRED header, ` +
      `then retry with a PAYMENT-SIGNATURE header (use an x402 client such as @x402/fetch). No account or API key is needed.`
    : "Development mode: DataForSEO sandbox data and local source snapshots, no payment.";

  const paths: Record<string, unknown> = {
    "/api/v1/services": {
      get: {
        operationId: "listServices",
        summary: "List services, prices and limits (free)",
        tags: ["free"],
        security: [],
        responses: { "200": { description: "Service catalog", content: { "application/json": { schema: { type: "object" } } } } },
      },
    },
    ...(freeSample && !env.FREE_SAMPLE_KEYWORD_METRICS
      ? {
          "/api/v1/free-sample/{serviceId}": {
            post: {
              operationId: "freeSampleService",
              summary: "Free sample: one call of a cheap single-call service, no payment (limited)",
              description: "Same JSON body as the paid route. One per service per client per day and a shared daily total; only single-call data services up to 0.05 USDC (see free_sample in /api/v1/services). Returns 403 for other services and 429 when used up.",
              tags: ["free"],
              security: [],
              parameters: [{ name: "serviceId", in: "path", required: true, schema: { type: "string" }, example: "google-serp" }],
              requestBody: { required: true, content: { "application/json": { schema: { type: "object" }, examples: { default: { value: { keyword: "running shoes" } } } } } },
              responses: {
                "200": { description: "Sample result (sample: true)", content: { "application/json": { schema: { type: "object" } } } },
                "403": errorResponse("No free sample for this service"),
                "429": errorResponse("Sample already used today, or today's samples are used up"),
                "400": errorResponse("Invalid input"),
              },
            },
          },
        }
      : {}),
    ...(freeSample && env.FREE_SAMPLE_KEYWORD_METRICS
      ? {
          "/api/v1/free-sample": {
            post: {
              operationId: "freeSample",
              summary: "Free sample: one keyword, no payment (limited)",
              description: "One keyword-metrics lookup for ONE keyword, no payment. Limited to one per day per client and a daily total; returns 429 when used up.",
              tags: ["free"],
              security: [],
              requestBody: {
                required: true,
                content: {
                  "application/json": {
                    schema: { type: "object", properties: { keyword: { type: "string", maxLength: 60 }, location_code: { type: "integer" }, language_code: { type: "string" } }, required: ["keyword"], additionalProperties: false },
                    examples: { default: { value: { keyword: "running shoes" } } },
                  },
                },
              },
              responses: {
                "200": { description: "Sample result (sample: true)", content: { "application/json": { schema: { type: "object" } } } },
                "429": errorResponse("Sample already used today, or today's samples are used up"),
                "400": errorResponse("Invalid input"),
              },
            },
          },
        }
      : {}),
    "/api/v1/locations": {
      get: {
        operationId: "findLocation",
        summary: "Find city/region location codes in Germany, Austria and Switzerland (free)",
        description: "City/region codes work for google-serp, local-business, news-search, local-market-check, business-profile and google-ai-mode. All other services take country codes (2276 Germany, 2040 Austria, 2756 Switzerland).",
        tags: ["free"],
        security: [],
        parameters: [
          { name: "q", in: "query", required: true, schema: { type: "string", minLength: 2, maxLength: 60 }, example: "rosenheim" },
          { name: "country", in: "query", required: false, schema: { type: "string", enum: ["DE", "AT", "CH"] } },
        ],
        responses: { "200": { description: "Matching locations", content: { "application/json": { schema: { type: "object" } } } }, "400": errorResponse("Query too short") },
      },
    },
    "/api/v1/wishlist": {
      post: {
        operationId: "wishlist",
        summary: "Tell us which data tool you would pay for (free)",
        description: "Write-only wishlist: one short text (10 to 300 characters, no personal data). Nothing is published and no reply is sent. Limited to 3 per day per client.",
        tags: ["free"],
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", properties: { text: { type: "string", minLength: 10, maxLength: 300 } }, required: ["text"], additionalProperties: false },
              examples: { default: { value: { text: "<describe the data tool you need and a fair price>" } } },
            },
          },
        },
        responses: {
          "200": { description: "Saved", content: { "application/json": { schema: { type: "object" } } } },
          "429": errorResponse("Too many wishes today"),
          "400": errorResponse("Invalid input"),
        },
      },
    },
    ...(freeSample
      ? {
          "/api/v1/free-sample/{serviceId}": {
            post: {
              operationId: "freeSampleService",
              summary: "Free sample of one service (limited)",
              description:
                "One free call of a single-call service priced up to 0.05 USDC, with the same JSON body as the paid route. A few per service per day per client (free_sample.per_client_per_day) and a shared daily total; returns 429 when used up and 403 for services without a sample (packages, higher prices). See free_sample in GET /api/v1/services.",
              tags: ["free"],
              security: [],
              parameters: [{ name: "serviceId", in: "path", required: true, schema: { type: "string" }, example: "google-serp" }],
              requestBody: { required: true, content: { "application/json": { schema: { type: "object" }, examples: { default: { value: { keyword: "running shoes", location_code: 2840, language_code: "en" } } } } } },
              responses: {
                "200": { description: "Sample result (sample: true)", content: { "application/json": { schema: { type: "object" } } } },
                "403": errorResponse("No free sample for this service"),
                "429": errorResponse("Sample already used today, or today's samples are used up"),
                "400": errorResponse("Invalid input"),
              },
            },
          },
        }
      : {}),
    "/api/v1/preflight/{serviceId}": {
      post: {
        operationId: "preflight",
        summary: "Validate an input without paying (free)",
        description: "Validates the input exactly like the paid route and checks budget and limits. Never calls the data provider and never charges.",
        tags: ["free"],
        security: [],
        parameters: [{ name: "serviceId", in: "path", required: true, schema: { type: "string", enum: services.map((s) => s.id) } }],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object" } } } },
        responses: {
          "200": { description: "Input is valid", content: { "application/json": { schema: { type: "object" } } } },
          "400": errorResponse("Invalid input"),
          "422": errorResponse("Unsupported parameters or cost ceiling"),
          "503": errorResponse("Service disabled or budget exhausted"),
        },
      },
    },
    "/api/v1/results/{requestId}": {
      get: {
        operationId: "getResult",
        summary: "Fetch a paid result again (free, needs the result token)",
        tags: ["free"],
        security: [{ resultToken: [] }],
        parameters: [{ name: "requestId", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "200": { description: "The stored result, or the request status if there is no result yet", content: { "application/json": { schema: { type: "object" } } } },
          "404": errorResponse("Unknown request id or invalid token"),
        },
      },
    },
    "/api/v1/results/{requestId}/retry": {
      post: {
        operationId: "retryRequest",
        summary: "Re-run a paid request that failed at the data provider (free, once)",
        tags: ["free"],
        security: [{ resultToken: [] }],
        parameters: [{ name: "requestId", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "200": { description: "The result", content: { "application/json": { schema: { type: "object" } } } },
          "404": errorResponse("Unknown request id or invalid token"),
          "409": errorResponse("Retry not available"),
        },
      },
    },
  };

  for (const s of services) {
    const requestSchema = inputJsonSchema(s.inputSchema);
    paths[s.route] = {
      post: {
        operationId: camel(s.id),
        summary: `${s.name} (${s.priceUsdc} USDC per call)`,
        description: `${s.summary}${s.notice ? `\n\nNOTE: ${s.notice}` : ""}\n\n${payDescription}\n\nMCP tool: \`${toolNameOf(s.id)}\`.`,
        tags: ["paid"],
        ...(paid ? { "x-payment-info": paymentInfo(s) } : {}),
        requestBody: { required: true, content: { "application/json": { schema: requestSchema, examples: { default: { value: s.example } } } } },
        responses: {
          "200": {
            description: "Result. Keep result_token to re-fetch it later.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ServiceResponse" },
                examples: {
                  default: {
                    value: { request_id: "00000000-0000-0000-0000-000000000000", service: s.id, data_source: s.executeLocal ? "local" : pipeline.dataSource, cached: false, result: s.outputExample, result_token: "<token>" },
                  },
                },
              },
            },
          },
          ...(paid
            ? {
                "402": {
                  description: "Payment Required",
                  headers: {
                    "PAYMENT-REQUIRED": {
                      description: "Base64-encoded x402 v2 PaymentRequired object: price, asset (USDC), network and payTo.",
                      schema: { type: "string" },
                    },
                  },
                },
              }
            : {}),
          "400": errorResponse("Invalid input. Nothing was charged."),
          "422": errorResponse("Unsupported parameters (e.g. location/language) or cost ceiling. Nothing was charged."),
          "429": errorResponse("Rate limited"),
          "502": errorResponse("Data provider failed after payment. The body contains request_id and result_token for one free retry."),
          "503": errorResponse("Service disabled, budget exhausted or provider busy. Nothing was charged."),
        },
      },
    };
  }

  Object.assign(paths, commercePaths(paid, giftcards === true));

  return {
    openapi: "3.1.0",
    info: {
      title: env.SITE_NAME,
      version: API_VERSION,
      summary: "Pay-per-call SEO data APIs for AI agents",
      description:
        "Keyword, SERP, competitor, intent and AI-demand data from DataForSEO, sold per call for small USDC payments via the x402 protocol. " +
        "No registration. Also available as an MCP server at /mcp.\n\n" +
        "For businesses only (B2B). By calling a paid endpoint you confirm that you act as a business and accept the terms of use (see termsOfService).\n\n" +
        payDescription,
      "x-guidance":
        "Start with GET /api/v1/services (free). Validate inputs with POST /api/v1/preflight/{serviceId} (free). " +
        "Call a paid POST endpoint with an x402 client: the first response is 402 with the price, then retry with the payment. " +
        "location_code is a country-level DataForSEO code (2840 US, 2276 DE, 2826 UK).",
      termsOfService: `${env.PUBLIC_BASE_URL}/legal.html#terms`,
      ...(env.CONTACT_EMAIL ? { contact: { email: env.CONTACT_EMAIL } } : {}),
      "x-mcp": { transport: "streamable-http", url: `${env.PUBLIC_BASE_URL}/mcp` },
    },
    ...(proofs.length ? { "x-discovery": { ownershipProofs: proofs } } : {}),
    servers: [{ url: env.PUBLIC_BASE_URL }],
    tags: [
      { name: "paid", description: "Paid endpoints (x402)" },
      { name: "free", description: "Free helper endpoints" },
      { name: "commerce", description: "Agent Commerce: gift cards (when switched on) and the finance directory" },
    ],
    paths,
    components: {
      securitySchemes: {
        resultToken: { type: "http", scheme: "bearer", description: "The result_token returned with the original paid response." },
        orderToken: { type: "http", scheme: "bearer", description: "The order_token returned with a gift card order." },
      },
      schemas: {
        Error: {
          type: "object",
          properties: { error: { type: "string" }, message: { type: "string" }, issues: { type: "array", items: { type: "object" } } },
          required: ["error"],
        },
        ServiceResponse: {
          type: "object",
          properties: {
            request_id: { type: "string", format: "uuid" },
            service: { type: "string" },
            data_source: { type: "string", enum: ["live", "sandbox", "local"], description: "sandbox = DataForSEO dummy test data; local = maintained source snapshot with its own retrieval date" },
            cached: { type: "boolean" },
            notice: { type: "string" },
            result: { type: "object", description: "Service-specific result; see the example." },
            result_token: { type: "string", description: "Secret needed to fetch this result again." },
          },
          required: ["request_id", "service", "data_source", "result"],
        },
      },
    },
  };
}

const json = (schema: Record<string, unknown> = { type: "object" }) => ({ "application/json": { schema } });

/** Agent Commerce paths. Gift cards are listed only when the module is on, so directories never index an offer that cannot be bought. */
function commercePaths(paid: boolean, giftcards: boolean): Record<string, unknown> {
  const finance = {
    "/api/v1/commerce": {
      get: { operationId: "commerceStatus", summary: "Status of the commerce modules (free)", tags: ["commerce", "free"], security: [], responses: { "200": { description: "Module status", content: json() } } },
    },
    "/api/v1/finance/partners": {
      get: {
        operationId: "financeDirectory",
        summary: "Directory of x402 financial services (free, information only)",
        description: "Independent third parties, listed for information. No partnership, no fees, no referral tracking; we never handle money for them.",
        tags: ["commerce", "free"],
        security: [],
        responses: { "200": { description: "Entries with sources and check date", content: json() } },
      },
    },
    "/api/v1/finance/offers": {
      get: {
        operationId: "financeOffers",
        summary: "Products of the listed financial services (free)",
        tags: ["commerce", "free"],
        security: [],
        parameters: [
          { name: "category", in: "query", required: false, schema: { type: "string", maxLength: 40 } },
          { name: "region", in: "query", required: false, schema: { type: "string", pattern: "^[A-Za-z]{2}$" }, example: "US" },
        ],
        responses: { "200": { description: "Offers", content: json() }, "400": errorResponse("Invalid filter") },
      },
    },
  };
  if (!giftcards) return finance;
  const money = { type: "string", pattern: "^\\d+\\.\\d{2}$" };
  return {
    ...finance,
    "/api/v1/giftcards/catalog": {
      get: { operationId: "giftcardCatalog", summary: "Gift card catalog overview (free)", tags: ["commerce", "free"], security: [], responses: { "200": { description: "Brands, countries, currencies, categories", content: json() }, "503": errorResponse("Switched off or supplier unavailable") } },
    },
    "/api/v1/giftcards/products": {
      get: {
        operationId: "giftcardProducts",
        summary: "Search gift card products (free)",
        tags: ["commerce", "free"],
        security: [],
        parameters: ["brand", "country", "currency", "category"].map((name) => ({ name, in: "query", required: false, schema: { type: "string" } })),
        responses: { "200": { description: "Products with allowed face values", content: json() }, "400": errorResponse("Invalid filter") },
      },
    },
    "/api/v1/giftcards/quote": {
      post: {
        operationId: "giftcardQuote",
        summary: "Binding price quote for one gift card (free)",
        description: "Checks price and availability at the supplier. The quote is valid until expires_at; the order must pay exactly price.amount_usdc.",
        tags: ["commerce", "free"],
        security: [],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", properties: { product_id: { type: "string" }, face_value: money }, required: ["product_id", "face_value"], additionalProperties: false }, examples: { default: { value: { product_id: "demo-books-de", face_value: "25.00" } } } } } },
        responses: {
          "200": { description: "quote_id, price, expires_at", content: json() },
          "400": errorResponse("Invalid input"),
          "404": errorResponse("Unknown product"),
          "409": errorResponse("Out of stock"),
          "422": errorResponse("Invalid face value or order too large"),
          "503": errorResponse("Switched off, paused, daily limit or supplier unavailable"),
        },
      },
    },
    "/api/v1/giftcards/orders": {
      post: {
        operationId: "giftcardOrder",
        summary: "Buy the gift card of a quote (x402, amount = quote)",
        description: "Without payment: HTTP 402 with the exact quoted amount. With payment: settles first, then orders the card once and returns the code with order_id and order_token. Never pay twice: a repeated payment returns status only.",
        tags: ["commerce", "paid"],
        ...(paid ? { "x-payment-info": { price: { mode: "dynamic", currency: "USD" }, protocols: [{ x402: {} }] } } : {}),
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", properties: { quote_id: { type: "string", format: "uuid" } }, required: ["quote_id"], additionalProperties: false } } } },
        responses: {
          "200": { description: "Delivered: gift_card {code, pin, expires_at}, order_id, order_token", content: json() },
          ...(paid ? { "402": { description: "Payment Required (amount of the quote)", headers: { "PAYMENT-REQUIRED": { description: "Base64-encoded x402 v2 PaymentRequired object", schema: { type: "string" } } } } } : {}),
          "400": errorResponse("Invalid input or payment. Nothing was charged."),
          "404": errorResponse("Unknown quote"),
          "409": errorResponse("Quote or payment already used"),
          "410": errorResponse("Quote expired"),
          "429": errorResponse("Wallet limit or payment in progress"),
          "502": errorResponse("Paid but not delivered: status refund_pending, keep order_token, do not pay again"),
          "503": errorResponse("Switched off, paused or daily limit"),
        },
      },
    },
    "/api/v1/giftcards/orders/{id}": {
      get: {
        operationId: "giftcardOrderStatus",
        summary: "Order status and code (order token)",
        tags: ["commerce", "free"],
        security: [{ orderToken: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Order; gift_card when delivered", content: json() }, "404": errorResponse("Unknown order or wrong token") },
      },
    },
  };
}
