/**
 * Centralized API URL helper for split deployment (Vercel frontend + Railway backend).
 *
 * - In local development (when VITE_API_URL is unset), returns relative paths
 *   such as "/api/customers" so requests go to the local Vite/Express server.
 * - In production (when VITE_API_URL is set, e.g. "https://your-app.up.railway.app"),
 *   returns full URLs such as "https://your-app.up.railway.app/api/customers".
 */

export function normalizeApiBaseUrl(raw?: string): string {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return "";
  }

  const withoutTrailingSlash = trimmed.replace(/\/+$/, "");

  if (
    /^https?:\/\//i.test(withoutTrailingSlash) ||
    withoutTrailingSlash.startsWith("/")
  ) {
    return withoutTrailingSlash;
  }

  throw new Error(
    `Invalid VITE_API_URL "${raw}". Expected an http(s):// URL or a leading "/".`,
  );
}

function readViteApiUrl(): string | undefined {
  try {
    return import.meta.env?.VITE_API_URL;
  } catch {
    return undefined;
  }
}

export const API_BASE_URL = normalizeApiBaseUrl(readViteApiUrl());

export function apiUrl(path: string, baseUrl: string = API_BASE_URL): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const normalizedBase = normalizeApiBaseUrl(baseUrl);

  return `${normalizedBase}${normalizedPath}`;
}

export function apiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  return fetch(apiUrl(path), {
    ...init,
    credentials: init.credentials ?? "include",
  });
}
