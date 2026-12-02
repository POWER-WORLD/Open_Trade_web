interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Bounded in-memory TTL cache for aggregate admin summaries.
 * Uses Map insertion order to evict expired or oldest entries when maxEntries is reached.
 */
export class BoundedTtlCache {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly maxEntries: number;
  private readonly defaultTtlMs: number;

  constructor(options: { maxEntries?: number; defaultTtlMs?: number } = {}) {
    this.maxEntries = Math.max(1, options.maxEntries ?? 100);
    this.defaultTtlMs = Math.max(100, options.defaultTtlMs ?? 20_000);
  }

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      return undefined;
    }

    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    // Refresh LRU order on hit
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs: number = this.defaultTtlMs): void {
    const safeTtlMs = Math.max(1, ttlMs);

    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      this.evictOne();
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + safeTtlMs,
    });
  }

  delete(key: string): boolean {
    return this.store.delete(key);
  }

  invalidatePrefix(prefix: string): number {
    let removed = 0;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        removed += 1;
      }
    }
    return removed;
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }

  private evictOne(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now >= entry.expiresAt) {
        this.store.delete(key);
        return;
      }
    }
    const oldestKey = this.store.keys().next().value;
    if (oldestKey !== undefined) {
      this.store.delete(oldestKey);
    }
  }
}

export const CACHE_KEYS = {
  ADMIN_STATS: 'admin:stats',
  DELIVERY_ANALYTICS_PREFIX: 'workforce:delivery:analytics:',
  SERVICE_ANALYTICS_PREFIX: 'workforce:service:analytics:',
} as const;

export const adminSummaryCache = new BoundedTtlCache({
  maxEntries: 128,
  defaultTtlMs: 20_000,
});

export function invalidateAdminSummaryCaches(): void {
  adminSummaryCache.delete(CACHE_KEYS.ADMIN_STATS);
  adminSummaryCache.invalidatePrefix(CACHE_KEYS.DELIVERY_ANALYTICS_PREFIX);
  adminSummaryCache.invalidatePrefix(CACHE_KEYS.SERVICE_ANALYTICS_PREFIX);
}
