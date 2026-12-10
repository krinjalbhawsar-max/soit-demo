/**
 * Server-Side In-Memory Cache with TTL, Request Deduplication, and Stale Fallback
 * 
 * Features:
 * 1. Second-accurate Time-To-Live (TTL).
 * 2. In-flight request deduplication (Single Flight pattern) to prevent concurrent
 *    requests from bombarding upstream APIs (Google Sheets).
 * 3. Graceful fallback: If an upstream refresh fails, serves previously cached stale data
 *    while clearly tagging it as stale.
 * 4. Structured logging for cache hits, misses, refreshes, and stale fallbacks.
 * 5. Backward-compatible with existing analytics cacheManager.
 */

export type ServerCacheEntry<T> = {
  data: T;
  createdAt: number;
  expiresAt: number;
};

export class ServerCache {
  private cache: Map<string, ServerCacheEntry<unknown>> = new Map();
  private inflightPromises: Map<string, Promise<unknown>> = new Map();

  /**
   * Retrieves entry if present and not expired.
   */
  get<T>(key: string): ServerCacheEntry<T> | null {
    const entry = this.cache.get(key) as ServerCacheEntry<T> | undefined;
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      return null;
    }

    return entry;
  }

  /**
   * Retrieves entry even if expired (used for stale-while-revalidate fallback on error).
   */
  getStale<T>(key: string): ServerCacheEntry<T> | null {
    return (this.cache.get(key) as ServerCacheEntry<T> | undefined) || null;
  }

  /**
   * Stores value with TTL in seconds.
   */
  set<T>(key: string, data: T, ttlSeconds: number): void {
    const now = Date.now();
    this.cache.set(key, {
      data,
      createdAt: now,
      expiresAt: now + ttlSeconds * 1000,
    });
  }

  /**
   * Invalidate specific key
   */
  delete(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Returns current cache size
   */
  getSize(): number {
    return this.cache.size;
  }

  /**
   * High-level server fetch with caching, in-flight deduplication, and stale fallback.
   */
  async fetchWithCache<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttlSeconds: number,
    options?: {
      forceRefresh?: boolean;
      allowStaleOnError?: boolean;
    },
  ): Promise<{
    data: T;
    isCached: boolean;
    isStale: boolean;
    ageSeconds: number;
  }> {
    // 1. Force Refresh: Invalidate existing cache entry if requested
    if (options?.forceRefresh) {
      console.log(`🔄 [ServerCache REFRESH] Invalidation triggered for "${key}"`);
      this.delete(key);
    } else {
      // 2. Check for active unexpired cache hit
      const cached = this.get<T>(key);
      if (cached) {
        const ageSeconds = Math.max(
          0,
          Math.round((Date.now() - cached.createdAt) / 1000),
        );
        console.log(
          `⚡ [ServerCache HIT] Key="${key}", Age=${ageSeconds}s, TTL=${ttlSeconds}s`,
        );
        return {
          data: cached.data,
          isCached: true,
          isStale: false,
          ageSeconds,
        };
      }
    }

    // 3. Request Deduplication: Await active in-flight request if one is already running
    if (this.inflightPromises.has(key)) {
      console.log(
        `⏳ [ServerCache DEDUPLICATE] Reusing active in-flight request for "${key}"`,
      );
      return (await this.inflightPromises.get(key)) as {
        data: T;
        isCached: boolean;
        isStale: boolean;
        ageSeconds: number;
      };
    }

    // 4. Cache Miss: Execute fetch function and cache result
    const fetchPromise = (async () => {
      try {
        console.log(`🌐 [ServerCache MISS] Fetching fresh data for "${key}"...`);
        const freshData = await fetchFn();
        this.set(key, freshData, ttlSeconds);
        return {
          data: freshData,
          isCached: false,
          isStale: false,
          ageSeconds: 0,
        };
      } catch (error) {
        // 5. Stale Fallback on Failure: Serve previous data if available
        const stale = this.getStale<T>(key);
        if (options?.allowStaleOnError !== false && stale) {
          const staleAge = Math.max(
            0,
            Math.round((Date.now() - stale.createdAt) / 1000),
          );
          console.warn(
            `⚠️ [ServerCache STALE-FALLBACK] Upstream fetch failed for "${key}". Serving stale data (Age=${staleAge}s). Error:`,
            error instanceof Error ? error.message : error,
          );
          return {
            data: stale.data,
            isCached: true,
            isStale: true,
            ageSeconds: staleAge,
          };
        }
        throw error;
      } finally {
        this.inflightPromises.delete(key);
      }
    })();

    this.inflightPromises.set(key, fetchPromise);
    return await fetchPromise;
  }
}

// Global server-side cache singleton
export const serverCache = new ServerCache();

/**
 * Convenient helper function for server route handlers
 */
export async function withServerCache<T>(
  key: string,
  fetchFn: () => Promise<T>,
  ttlSeconds: number,
  options?: {
    forceRefresh?: boolean;
    allowStaleOnError?: boolean;
  },
) {
  return serverCache.fetchWithCache<T>(key, fetchFn, ttlSeconds, options);
}

// ==========================================
// Backward Compatibility for existing Analytics
// ==========================================

type CacheEntry<T> = {
  data: T;
  expiresAt: number;
};

class CacheManager {
  private cache: Map<string, CacheEntry<unknown>> = new Map();

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return entry.data as T;
  }

  set<T>(key: string, data: T, ttlMinutes: number = 15): void {
    const expiresAt = Date.now() + ttlMinutes * 60 * 1000;
    this.cache.set(key, { data, expiresAt });
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  getSize(): number {
    return this.cache.size;
  }
}

const cacheManager = new CacheManager();
export default cacheManager;

export async function withCache<T>(
  key: string,
  fetchFn: () => Promise<T>,
  ttlMinutes: number = 15,
): Promise<T> {
  const cached = cacheManager.get<T>(key);
  if (cached !== null) {
    console.log(`[Cache HIT] ${key}`);
    return cached;
  }

  console.log(`[Cache MISS] ${key} - Fetching fresh data...`);
  const data = await fetchFn();
  cacheManager.set(key, data, ttlMinutes);
  return data;
}
