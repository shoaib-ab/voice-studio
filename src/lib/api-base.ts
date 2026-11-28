/**
 * Centralized API Base URL Provider
 * =================================
 * When deployed to Cloudflare Pages with an external backend (e.g., Oracle Cloud VM):
 * Set `VITE_API_URL=https://api.yourdomain.com` in Cloudflare Pages environment variables.
 * In local dev or reverse-proxy mode, this defaults to "" (same-origin relative paths).
 */

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") return "";

  const viteApiUrl =
    typeof import.meta !== "undefined" && import.meta.env
      ? import.meta.env.VITE_API_URL || ""
      : "";
  const nextApiUrl =
    typeof process !== "undefined" && process.env
      ? process.env.NEXT_PUBLIC_API_URL || ""
      : "";

  const envUrl = viteApiUrl || nextApiUrl;
  return envUrl ? String(envUrl).trim().replace(/\/+$/, "") : "";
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

/**
 * Resolves a backend-served relative media or API path (e.g. "/generated-voices/..." or "/api/reference/...")
 * against the configured external API base URL while leaving blob:, data:, http(s):, and static public paths untouched.
 */
export function resolveMediaUrl(url?: string | null): string {
  if (!url) return "";
  if (
    url.startsWith("data:") ||
    url.startsWith("blob:") ||
    url.startsWith("http://") ||
    url.startsWith("https://")
  ) {
    return url;
  }
  if (url.startsWith("/api/") || url.startsWith("/generated-voices/")) {
    return buildApiUrl(url);
  }
  return url;
}

