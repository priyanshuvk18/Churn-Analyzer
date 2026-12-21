import session, { type SessionData } from "express-session";
import type { Pool, RowDataPacket } from "mysql2/promise";

export interface MySQLSessionStoreOptions {
  pool?: Pool;
  getPool?: () => Pool;
  tableName?: string;
  defaultTtlMs?: number;
  cleanupIntervalMs?: number;
}

interface SessionRow extends RowDataPacket {
  sess: string;
  expires: number;
}

const VALID_TABLE_NAME = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

/**
 * Shared MySQL-backed express-session store using the existing mysql2 pool.
 * Safe for production restarts and multi-instance deployments (no MemoryStore).
 */
export class MySQLSessionStore extends session.Store {
  private readonly getPoolFn: () => Pool;
  private readonly tableName: string;
  private readonly defaultTtlMs: number;
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor(options: MySQLSessionStoreOptions) {
    super();

    if (!options.pool && !options.getPool) {
      throw new Error("MySQLSessionStore requires either pool or getPool");
    }

    const tableName = options.tableName || "sessions";
    if (!VALID_TABLE_NAME.test(tableName)) {
      throw new Error(`Invalid session table name: ${tableName}`);
    }

    this.getPoolFn = options.getPool || (() => options.pool!);
    this.tableName = tableName;
    this.defaultTtlMs = options.defaultTtlMs ?? 24 * 60 * 60 * 1000;

    const cleanupIntervalMs = options.cleanupIntervalMs ?? 15 * 60 * 1000;
    if (cleanupIntervalMs > 0) {
      this.cleanupTimer = setInterval(() => {
        void this.pruneExpired().catch((err) => {
          console.error("[SessionStore] Failed to prune expired sessions:", err?.message || err);
        });
      }, cleanupIntervalMs);
      this.cleanupTimer.unref();
    }
  }

  private resolveExpiresAt(sess: SessionData): number {
    const cookieExpires = sess?.cookie?.expires;
    if (cookieExpires) {
      const ts = new Date(cookieExpires).getTime();
      if (Number.isFinite(ts)) {
        return ts;
      }
    }

    const maxAge = sess?.cookie?.maxAge;
    if (typeof maxAge === "number" && Number.isFinite(maxAge) && maxAge > 0) {
      return Date.now() + maxAge;
    }

    return Date.now() + this.defaultTtlMs;
  }

  async pruneExpired(): Promise<void> {
    const pool = this.getPoolFn();
    await pool.execute(`DELETE FROM \`${this.tableName}\` WHERE expires <= ?`, [
      Date.now(),
    ]);
  }

  override get(
    sid: string,
    callback: (err: any, session?: SessionData | null) => void,
  ): void {
    void (async () => {
      try {
        const pool = this.getPoolFn();
        const [rows] = await pool.execute<SessionRow[]>(
          `SELECT sess, expires FROM \`${this.tableName}\` WHERE sid = ? LIMIT 1`,
          [sid],
        );

        if (!rows || rows.length === 0) {
          return callback(null, null);
        }

        const row = rows[0];
        if (Number(row.expires) <= Date.now()) {
          await pool.execute(`DELETE FROM \`${this.tableName}\` WHERE sid = ?`, [sid]);
          return callback(null, null);
        }

        const parsed = JSON.parse(row.sess) as SessionData;
        return callback(null, parsed);
      } catch (err) {
        return callback(err);
      }
    })();
  }

  override set(
    sid: string,
    sess: SessionData,
    callback?: (err?: any) => void,
  ): void {
    void (async () => {
      try {
        const pool = this.getPoolFn();
        const serialized = JSON.stringify(sess);
        const expires = this.resolveExpiresAt(sess);

        await pool.execute(
          `INSERT INTO \`${this.tableName}\` (sid, sess, expires)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE sess = VALUES(sess), expires = VALUES(expires)`,
          [sid, serialized, expires],
        );

        callback?.();
      } catch (err) {
        callback?.(err);
      }
    })();
  }

  override destroy(sid: string, callback?: (err?: any) => void): void {
    void (async () => {
      try {
        const pool = this.getPoolFn();
        await pool.execute(`DELETE FROM \`${this.tableName}\` WHERE sid = ?`, [sid]);
        callback?.();
      } catch (err) {
        callback?.(err);
      }
    })();
  }

  override touch(
    sid: string,
    sess: SessionData,
    callback?: (err?: any) => void,
  ): void {
    void (async () => {
      try {
        const pool = this.getPoolFn();
        const expires = this.resolveExpiresAt(sess);
        await pool.execute(
          `UPDATE \`${this.tableName}\` SET expires = ? WHERE sid = ?`,
          [expires, sid],
        );
        callback?.();
      } catch (err) {
        callback?.(err);
      }
    })();
  }

  close(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
  }
}
