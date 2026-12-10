/**
 * Centralized API Configuration
 * 
 * Single source of truth for all API endpoints, base URLs, and cache settings
 * used across the SOIT RGPV website.
 */

export const API_CONFIG = {
  /**
   * Base URL for API requests. Defaults to empty string for relative paths
   * in the browser or can be set via NEXT_PUBLIC_API_BASE_URL for absolute URLs.
   */
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "",

  /**
   * Centralized endpoint definitions
   */
  endpoints: {
    alumni: {
      /** GET /api/alumni/verified - Server-verified alumni with server-side caching */
      verified: "/api/alumni/verified",
      /** GET /api/alumni - General alumni query endpoint */
      all: "/api/alumni",
      /** POST /api/alumni/revalidate - Cache invalidation and revalidation endpoint */
      revalidate: "/api/alumni/revalidate",
    },
    faqChat: "/api/faq-chat",
  },

  /**
   * Server-side cache settings
   */
  cache: {
    /** Time-To-Live in seconds for verified alumni data (default: 60s) */
    verifiedAlumniTtlSeconds: parseInt(
      process.env.ALUMNI_CACHE_TTL_SECONDS ||
        process.env.NEXT_PUBLIC_ALUMNI_CACHE_TTL_SECONDS ||
        "60",
      10,
    ),
  },

  /**
   * Optional client-side authorization headers for admin-triggered invalidation
   */
  auth: {
    adminSecret: process.env.NEXT_PUBLIC_ADMIN_REVALIDATE_SECRET || "",
  },
} as const;

/**
 * Builds a fully qualified or clean relative URL for an endpoint
 */
export function getApiUrl(endpoint: string): string {
  const base = (API_CONFIG.baseUrl || "").replace(/\/+$/, "");
  const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return base ? `${base}${path}` : path;
}

export default API_CONFIG;
