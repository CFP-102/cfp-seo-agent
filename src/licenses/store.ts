import type { DatabaseSync } from "node:sqlite";

/**
 * License ledger (same SQLite file, own table). Stored per license: Digistore order id, plan, state, paid period,
 * credits and a SHA-256 hash of the license key. Not stored: the key itself, names, e-mail or postal addresses,
 * IP addresses, IPN payloads.
 */
export type LicenseStatus = "active" | "blocked" | "expired";

export interface LicenseRow {
  id: string;
  key_hash: string;
  order_id: string;
  plan_id: string;
  status: LicenseStatus;
  status_reason: string | null;
  period_key: string;
  period_end: string;
  credits_total: number;
  credits_used: number;
  checked_at: string;
  check_ok_at: string;
  recheck: number;
  created_at: string;
  updated_at: string;
}

export interface LicenseState {
  plan_id: string;
  status: LicenseStatus;
  status_reason: string | null;
  period_key: string;
  period_end: string;
  credits_total: number;
}

export class LicenseStore {
  constructor(private readonly db: DatabaseSync) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS licenses (
        id TEXT PRIMARY KEY,
        key_hash TEXT NOT NULL UNIQUE,
        order_id TEXT NOT NULL UNIQUE,
        plan_id TEXT NOT NULL,
        status TEXT NOT NULL,
        status_reason TEXT,
        period_key TEXT NOT NULL,
        period_end TEXT NOT NULL,
        credits_total INTEGER NOT NULL,
        credits_used INTEGER NOT NULL DEFAULT 0,
        checked_at TEXT NOT NULL,
        check_ok_at TEXT NOT NULL,
        recheck INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
  }

  byKeyHash(hash: string): LicenseRow | undefined {
    return this.db.prepare("SELECT * FROM licenses WHERE key_hash = ?").get(hash) as LicenseRow | undefined;
  }

  byOrder(orderId: string): LicenseRow | undefined {
    return this.db.prepare("SELECT * FROM licenses WHERE order_id = ?").get(orderId) as LicenseRow | undefined;
  }

  get(id: string): LicenseRow | undefined {
    return this.db.prepare("SELECT * FROM licenses WHERE id = ?").get(id) as LicenseRow | undefined;
  }

  insert(row: { id: string; key_hash: string; order_id: string }, s: LicenseState, now: string): boolean {
    try {
      this.db
        .prepare(
          `INSERT INTO licenses (id, key_hash, order_id, plan_id, status, status_reason, period_key, period_end, credits_total, credits_used, checked_at, check_ok_at, recheck, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?, ?)`,
        )
        .run(row.id, row.key_hash, row.order_id, s.plan_id, s.status, s.status_reason, s.period_key, s.period_end, s.credits_total, now, now, now, now);
      return true;
    } catch {
      return false; // order or key already registered
    }
  }

  /** Apply a fresh state from Digistore. A new paid period (new last payment) resets the used credits. */
  applyState(id: string, s: LicenseState, now: string): void {
    this.db
      .prepare(
        `UPDATE licenses SET plan_id = ?, status = ?, status_reason = ?, period_end = ?, credits_total = ?,
           credits_used = CASE WHEN period_key = ? THEN credits_used ELSE 0 END, period_key = ?,
           checked_at = ?, check_ok_at = ?, recheck = 0, updated_at = ? WHERE id = ?`,
      )
      .run(s.plan_id, s.status, s.status_reason, s.period_end, s.credits_total, s.period_key, s.period_key, now, now, now, id);
  }

  /** Digistore could not be reached: remember the attempt so we do not hammer it, keep the last known state. */
  touchFailedCheck(id: string, now: string): void {
    this.db.prepare("UPDATE licenses SET checked_at = ?, updated_at = ? WHERE id = ?").run(now, now, id);
  }

  /** IPN for this order: check again on next use; refunds and chargebacks block at once. */
  flag(orderId: string, block: string | null, now: string): boolean {
    const r = block
      ? this.db.prepare("UPDATE licenses SET recheck = 1, status = 'blocked', status_reason = ?, updated_at = ? WHERE order_id = ?").run(block, now, orderId)
      : this.db.prepare("UPDATE licenses SET recheck = 1, updated_at = ? WHERE order_id = ?").run(now, orderId);
    return Number(r.changes) === 1;
  }

  /** Atomic: take `credits` only if the license is active, inside its period and has enough left. */
  debit(id: string, credits: number, now: string): boolean {
    const r = this.db
      .prepare("UPDATE licenses SET credits_used = credits_used + ?, updated_at = ? WHERE id = ? AND status = 'active' AND period_end >= ? AND credits_used + ? <= credits_total")
      .run(credits, now, id, now, credits);
    return Number(r.changes) === 1;
  }

  /** Give credits back (failed call), only within the same period. */
  refund(id: string, credits: number, periodKey: string, now: string): void {
    this.db
      .prepare("UPDATE licenses SET credits_used = MAX(0, credits_used - ?), updated_at = ? WHERE id = ? AND period_key = ?")
      .run(credits, now, id, periodKey);
  }

  /** Data minimization: forget licenses whose paid period ended more than `days` ago (or that were blocked that long ago). */
  purge(days: number, now: Date = new Date()): number {
    const cutoff = new Date(now.getTime() - days * 86_400_000).toISOString();
    const r = this.db.prepare("DELETE FROM licenses WHERE (period_end < ?) OR (status = 'blocked' AND updated_at < ?)").run(cutoff, cutoff);
    return Number(r.changes);
  }

  counts(): { active: number; total: number } {
    const r = this.db.prepare("SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) AS active FROM licenses").get() as { total: number; active: number };
    return { active: Number(r.active), total: Number(r.total) };
  }
}
