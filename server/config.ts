import type { CookieOptions } from "express-session";

export type SameSitePolicy = "lax" | "none" | "strict";

export function normalizeOrigin(raw?: string): string | null {
  const trimmed = raw?.trim();
  if (!trimmed || trimmed === "*") {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function resolveAllowedOrigins(
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const isProd = env.NODE_ENV === "production";
  const raw = env.APP_ORIGIN?.trim() || env.APP_URL?.trim() || "";

  if (!raw) {
    return [];
  }

  const origins: string[] = [];
  const invalid: string[] = [];

  for (const entry of raw.split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;

    if (trimmed === "*") {
      if (isProd) {
        throw new Error(
          "APP_ORIGIN cannot be '*' in production when credentials are enabled. Set the exact Vercel frontend origin (e.g. https://your-app.vercel.app).",
        );
      }
      continue;
    }

    const normalized = normalizeOrigin(trimmed);
    if (!normalized) {
      invalid.push(trimmed);
      continue;
    }

    if (!origins.includes(normalized)) {
      origins.push(normalized);
    }
  }

  if (invalid.length > 0 && isProd) {
    throw new Error(
      `Invalid origin value(s) in APP_ORIGIN/APP_URL: ${invalid.join(", ")}`,
    );
  }

  return origins;
}

export function createCorsOriginHandler(
  allowedOrigins: string[],
  isProd: boolean,
) {
  const allowedSet = new Set(allowedOrigins);

  return (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void,
  ) => {
    // Allow non-browser requests with no Origin header (health checks, curl, server-to-server)
    if (!origin) {
      return callback(null, true);
    }

    // In local development, reflect any origin so localhost / LAN dev servers work smoothly
    if (!isProd) {
      return callback(null, true);
    }

    const normalized = normalizeOrigin(origin);
    if (normalized && allowedSet.has(normalized)) {
      return callback(null, true);
    }

    // Disallow cleanly (no CORS headers) instead of throwing a 500 error
    return callback(null, false);
  };
}

export function resolveSessionMaxAge(
  env: NodeJS.ProcessEnv = process.env,
): number {
  const raw = env.SESSION_MAX_AGE?.trim();
  if (!raw) return 24 * 60 * 60 * 1000;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 24 * 60 * 60 * 1000;
  }
  return parsed;
}

export interface ResolvedCookieOptions extends CookieOptions {
  httpOnly: true;
  secure: boolean;
  sameSite: SameSitePolicy;
  path: string;
  maxAge: number;
}

export function resolveCookieOptions(
  env: NodeJS.ProcessEnv = process.env,
): ResolvedCookieOptions {
  const isProd = env.NODE_ENV === "production";

  const rawSameSite = env.COOKIE_SAMESITE?.trim().toLowerCase();
  let sameSite: SameSitePolicy;

  if (
    rawSameSite === "lax" ||
    rawSameSite === "none" ||
    rawSameSite === "strict"
  ) {
    sameSite = rawSameSite;
  } else if (isProd) {
    // Split deployment (Vercel frontend <-> Railway backend) is cross-site,
    // which requires SameSite=None; Secure for session cookies to be sent.
    sameSite = "none";
  } else {
    sameSite = "lax";
  }

  const rawSecure = env.COOKIE_SECURE?.trim().toLowerCase();
  let secure: boolean;

  if (rawSecure === "true") {
    secure = true;
  } else if (rawSecure === "false") {
    if (sameSite === "none" && isProd) {
      throw new Error(
        "COOKIE_SECURE cannot be false when COOKIE_SAMESITE=none in production.",
      );
    }
    secure = false;
  } else {
    secure = isProd || sameSite === "none";
  }

  if (sameSite === "none" && !secure) {
    // Browsers reject SameSite=None cookies without Secure.
    secure = true;
  }

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: "/",
    maxAge: resolveSessionMaxAge(env),
  };
}

export function resolveAppOriginSummary(
  env: NodeJS.ProcessEnv = process.env,
): { source: "APP_ORIGIN" | "APP_URL" | "none"; origins: string[] } {
  const origins = resolveAllowedOrigins(env);
  if (env.APP_ORIGIN?.trim()) {
    return { source: "APP_ORIGIN", origins };
  }
  if (env.APP_URL?.trim()) {
    return { source: "APP_URL", origins };
  }
  return { source: "none", origins };
}
