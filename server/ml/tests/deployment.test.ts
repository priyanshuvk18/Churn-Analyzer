import assert from "node:assert/strict";
import { test } from "node:test";
import type { SessionData } from "express-session";

import { apiUrl, normalizeApiBaseUrl } from "../../../client/src/lib/api";
import {
  normalizeOrigin,
  resolveAllowedOrigins,
  createCorsOriginHandler,
  resolveCookieOptions,
  resolveAppOriginSummary,
} from "../../config";
import { MySQLSessionStore } from "../../sessionStore";

test("apiUrl preserves relative URLs when VITE_API_URL is empty", () => {
  assert.equal(normalizeApiBaseUrl(""), "");
  assert.equal(normalizeApiBaseUrl("   "), "");
  assert.equal(normalizeApiBaseUrl(undefined), "");
  assert.equal(apiUrl("/api/customers", ""), "/api/customers");
  assert.equal(apiUrl("api/customers", ""), "/api/customers");
});

test("apiUrl joins Railway backend base URL cleanly", () => {
  assert.equal(
    normalizeApiBaseUrl("https://churn-api.up.railway.app/"),
    "https://churn-api.up.railway.app",
  );
  assert.equal(
    apiUrl("/api/auth/user", "https://churn-api.up.railway.app/"),
    "https://churn-api.up.railway.app/api/auth/user",
  );
  assert.equal(
    apiUrl("api/predict", "https://churn-api.up.railway.app"),
    "https://churn-api.up.railway.app/api/predict",
  );
  assert.equal(
    apiUrl("https://other.example.com/hook", "https://churn-api.up.railway.app"),
    "https://other.example.com/hook",
  );
});

test("normalizeApiBaseUrl rejects invalid non-URL values", () => {
  assert.throws(() => normalizeApiBaseUrl("churn-api.up.railway.app"));
});

test("CORS origin resolution supports APP_ORIGIN, APP_URL fallback, and rejects wildcard in prod", () => {
  assert.equal(normalizeOrigin("https://churn.vercel.app/"), "https://churn.vercel.app");
  assert.equal(normalizeOrigin("*"), null);

  assert.deepEqual(
    resolveAllowedOrigins({
      NODE_ENV: "production",
      APP_ORIGIN: "https://churn.vercel.app/, https://app.example.com",
    }),
    ["https://churn.vercel.app", "https://app.example.com"],
  );

  // Fallback to APP_URL when APP_ORIGIN is absent
  assert.deepEqual(
    resolveAppOriginSummary({
      NODE_ENV: "production",
      APP_URL: "https://legacy.vercel.app",
    }),
    { source: "APP_URL", origins: ["https://legacy.vercel.app"] },
  );

  // APP_ORIGIN takes precedence over APP_URL
  assert.deepEqual(
    resolveAppOriginSummary({
      NODE_ENV: "production",
      APP_ORIGIN: "https://primary.vercel.app",
      APP_URL: "https://legacy.vercel.app",
    }),
    { source: "APP_ORIGIN", origins: ["https://primary.vercel.app"] },
  );

  assert.throws(() =>
    resolveAllowedOrigins({
      NODE_ENV: "production",
      APP_ORIGIN: "*",
    }),
  );
});

test("createCorsOriginHandler enforces allowlist in production and reflects in dev", () => {
  const prodHandler = createCorsOriginHandler(["https://churn.vercel.app"], true);
  let result: { err: Error | null; allow?: boolean } = { err: null };

  prodHandler(undefined, (err, allow) => { result = { err, allow }; });
  assert.equal(result.allow, true);

  prodHandler("https://churn.vercel.app", (err, allow) => { result = { err, allow }; });
  assert.equal(result.allow, true);

  prodHandler("https://evil.example.com", (err, allow) => { result = { err, allow }; });
  assert.equal(result.err, null);
  assert.equal(result.allow, false);

  const devHandler = createCorsOriginHandler([], false);
  devHandler("http://localhost:5173", (err, allow) => { result = { err, allow }; });
  assert.equal(result.allow, true);
});

test("resolveCookieOptions configures cross-origin secure cookies in prod and lax in dev", () => {
  const prod = resolveCookieOptions({ NODE_ENV: "production" });
  assert.equal(prod.httpOnly, true);
  assert.equal(prod.secure, true);
  assert.equal(prod.sameSite, "none");
  assert.equal(prod.path, "/");

  const dev = resolveCookieOptions({ NODE_ENV: "development" });
  assert.equal(dev.httpOnly, true);
  assert.equal(dev.secure, false);
  assert.equal(dev.sameSite, "lax");

  const override = resolveCookieOptions({
    NODE_ENV: "production",
    COOKIE_SAMESITE: "lax",
    SESSION_MAX_AGE: "3600000",
  });
  assert.equal(override.sameSite, "lax");
  assert.equal(override.secure, true);
  assert.equal(override.maxAge, 3600000);

  assert.throws(() =>
    resolveCookieOptions({
      NODE_ENV: "production",
      COOKIE_SAMESITE: "none",
      COOKIE_SECURE: "false",
    }),
  );
});

test("MySQLSessionStore persists, retrieves, touches, expires, and destroys sessions", async () => {
  const rows = new Map<string, { sess: string; expires: number }>();
  const mockPool: any = {
    async execute(sql: string, params: any[]) {
      if (sql.startsWith("INSERT INTO")) {
        rows.set(params[0], { sess: params[1], expires: params[2] });
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith("SELECT sess, expires")) {
        const entry = rows.get(params[0]);
        return [entry ? [entry] : []];
      }
      if (sql.startsWith("UPDATE")) {
        const entry = rows.get(params[1]);
        if (entry) entry.expires = params[0];
        return [{ affectedRows: entry ? 1 : 0 }];
      }
      if (sql.startsWith("DELETE FROM") && sql.includes("sid = ?")) {
        rows.delete(params[0]);
        return [{ affectedRows: 1 }];
      }
      return [[]];
    },
  };

  const store = new MySQLSessionStore({ pool: mockPool, cleanupIntervalMs: 0 });
  const sampleSession: SessionData = {
    cookie: {
      originalMaxAge: 60000,
      maxAge: 60000,
      path: "/",
      httpOnly: true,
    },
    passport: { user: 42 },
  } as any;

  await new Promise<void>((resolve, reject) =>
    store.set("sid-1", sampleSession, (err) => (err ? reject(err) : resolve())),
  );

  const fetched = await new Promise<SessionData | null | undefined>((resolve, reject) =>
    store.get("sid-1", (err, s) => (err ? reject(err) : resolve(s))),
  );
  assert.equal((fetched as any)?.passport?.user, 42);

  await new Promise<void>((resolve, reject) =>
    store.touch("sid-1", sampleSession, (err) => (err ? reject(err) : resolve())),
  );

  // Expire session and confirm get returns null and deletes it
  rows.get("sid-1")!.expires = Date.now() - 1000;
  const expired = await new Promise<SessionData | null | undefined>((resolve, reject) =>
    store.get("sid-1", (err, s) => (err ? reject(err) : resolve(s))),
  );
  assert.equal(expired, null);
  assert.equal(rows.has("sid-1"), false);

  await new Promise<void>((resolve, reject) =>
    store.set("sid-2", sampleSession, (err) => (err ? reject(err) : resolve())),
  );
  await new Promise<void>((resolve, reject) =>
    store.destroy("sid-2", (err) => (err ? reject(err) : resolve())),
  );
  assert.equal(rows.has("sid-2"), false);

  store.close();
});
