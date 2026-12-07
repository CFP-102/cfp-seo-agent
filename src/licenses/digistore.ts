import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Digistore24 helpers: IPN signature (official PHP example digistore24.com/download/ipn/examples/ipn/sha_sign.php)
 * and the two read-only API calls we need (digistore24.com/api/docs/openapi.yaml, header X-DS-API-KEY).
 */

/** PHP rawurlencode (RFC 3986), as used by http_build_query(..., PHP_QUERY_RFC3986). */
const rawUrlEncode = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/**
 * Turn a raw application/x-www-form-urlencoded body into the key/value map PHP's $_POST would see for the
 * signature: plain keys as strings; bracket keys (a[b]=1) grouped under their base key and re-encoded the way
 * http_build_query(..., RFC3986) would encode the array. Later duplicates of a plain key win, like PHP.
 */
export function phpPostFields(raw: string): Map<string, string> {
  const plain = new Map<string, string>();
  const nested = new Map<string, string[]>();
  for (const [k, v] of new URLSearchParams(raw)) {
    const i = k.indexOf("[");
    if (i > 0 && k.includes("]", i)) {
      const base = k.slice(0, i);
      const rest = k.slice(i);
      // "[b][c]" -> "b[c]" (outer brackets of the first level dropped, as http_build_query writes the sub key)
      const close = rest.indexOf("]");
      const sub = rest.slice(1, close) + rest.slice(close + 1);
      const parts = nested.get(base) ?? [];
      parts.push(`${rawUrlEncode(sub)}=${rawUrlEncode(v)}`);
      nested.set(base, parts);
      plain.delete(base);
    } else {
      plain.set(k, v);
      nested.delete(k);
    }
  }
  for (const [k, parts] of nested) plain.set(k, parts.join("&"));
  return plain;
}

/** Official algorithm: drop sha_sign/SHASIGN, sort keys (byte order), skip empty values, sha512 over KEY=value+passphrase, upper-case hex. */
export function digistoreSignature(fields: Map<string, string>, passphrase: string): string {
  const keys = [...fields.keys()].filter((k) => k !== "sha_sign" && k !== "SHASIGN").sort((a, b) => (Buffer.compare(Buffer.from(a), Buffer.from(b))));
  let s = "";
  for (const k of keys) {
    const v = fields.get(k)!;
    if (v === "") continue;
    s += `${k}=${v}${passphrase}`;
  }
  return createHash("sha512").update(s, "utf8").digest("hex").toUpperCase();
}

export function safeEqualString(a: string, b: string): boolean {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y) && a.length === b.length;
}

export interface PurchaseFacts {
  /** validateLicenseKey: key belongs to the order and the purchase may be delivered. */
  licenseValid: boolean;
  productId: string;
  planId: string;
  /** Paid-until date (YYYY-MM-DD) for subscriptions, if Digistore reports one. */
  paidUntil: string | null;
  /** Payment transactions, oldest first. */
  payments: { id: string; at: string }[];
  refunded: boolean;
}

export type DigistoreApiResult = { ok: true; facts: PurchaseFacts } | { ok: false; reason: "invalid" | "unavailable" };

export interface DigistoreApi {
  check(orderId: string, licenseKey: string): Promise<DigistoreApiResult>;
}

const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");

/** Read-only API client. Never logs the key, the order or the response (it contains buyer data). */
export function createDigistoreApi(opts: { url: string; apiKey: string; fetchImpl?: typeof fetch; timeoutMs?: number }): DigistoreApi {
  const doFetch = opts.fetchImpl ?? fetch;
  async function call(fn: string, params: Record<string, string>): Promise<Record<string, unknown> | "error" | "unavailable"> {
    const url = `${opts.url}/${fn}?${new URLSearchParams({ ...params, language: "en" }).toString()}`;
    let res: Response;
    try {
      res = await doFetch(url, {
        method: "GET",
        headers: { "X-DS-API-KEY": opts.apiKey, Accept: "application/json" },
        redirect: "error",
        signal: AbortSignal.timeout(opts.timeoutMs ?? 10_000),
      });
    } catch {
      return "unavailable";
    }
    if (res.status >= 500) return "unavailable";
    const text = await res.text().catch(() => "");
    if (text.length > 1_000_000) return "unavailable";
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return "unavailable";
    }
    const b = (body ?? {}) as Record<string, unknown>;
    // The envelope's `result` is authoritative; many failures come back on HTTP 200 (see openapi.yaml ApiErrorResponse).
    if (b.result !== "success") {
      // 2 / 10 = invalid API key: our configuration problem, not the customer's.
      return b.code === 2 || b.code === 10 ? "unavailable" : "error";
    }
    const data = b.data;
    return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : "error";
  }

  return {
    async check(orderId, licenseKey) {
      const v = await call("validateLicenseKey", { purchase_id: orderId, license_key: licenseKey });
      if (v === "unavailable") return { ok: false, reason: "unavailable" };
      if (v === "error") return { ok: false, reason: "invalid" };
      if (v.is_license_key_found !== "Y") return { ok: false, reason: "invalid" };
      const p = await call("getPurchase", { purchase_id: orderId });
      if (p === "unavailable") return { ok: false, reason: "unavailable" };
      if (p === "error") return { ok: false, reason: "invalid" };
      const txs = Array.isArray(p.transaction_list) ? (p.transaction_list as Record<string, unknown>[]) : [];
      const payments = txs
        .filter((t) => t && t.type === "payment" && str(t.id) && str(t.created_at))
        .map((t) => ({ id: str(t.id), at: str(t.created_at) }))
        .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
      const paidUntil = str(v.paid_until);
      return {
        ok: true,
        facts: {
          licenseValid: v.is_license_valid === "Y",
          productId: str(v.product_id),
          planId: str(p.payplan_id),
          paidUntil: /^\d{4}-\d{2}-\d{2}/.test(paidUntil) ? paidUntil.slice(0, 10) : null,
          payments,
          refunded: txs.some((t) => t && t.type === "refund"),
        },
      };
    },
  };
}
