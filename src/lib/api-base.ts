/**
 * Centralized API Base URL Provider
 * =================================
 * When deployed to Cloudflare Pages with an external backend (e.g., Oracle Cloud VM):
 * Set `VITE_API_URL=https://api.yourdomain.com` in Cloudflare Pages environment variables.
 * In local dev or reverse-proxy mode, this defaults to "" (same-origin relative paths).
 */

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") return "";

  const envUrl =
    (import.meta as any)?.env?.VITE_API_URL ||
    (typeof process !== "undefined" ? (process as any)?.env?.NEXT_PUBLIC_API_URL : "");

  return envUrl ? String(envUrl).replace(/\/+$/, "") : "";
}

/**
 * Builds a full API endpoint URL using the configured backend host.
 * @param path - e.g. "/api/pdf/inspect" or "/api/tts/synthesize"
 */
export function buildApiUrl(path: string): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const base = getApiBaseUrl();
  return `${base}${cleanPath}`;
}
