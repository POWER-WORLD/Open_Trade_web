import { createClient } from 'redis';
import { env } from '../config/env.js';

const MAX_MEMORY_ENTRIES = 500;
const FALLBACK_MAX_TTL_SECONDS = 30;
const REDIS_CONNECT_TIMEOUT_MS = 3000;
const LOG_THROTTLE_MS = 60000;

/**
 * Bounded LRU in-memory cache + optional Redis distributed cache with single-flight coalescing.
 * All public helpers degrade gracefully and never throw on Redis unavailability.
 */
class CacheService {
  constructor() {
    this.redisClient = null;
    this.redisReady = false;
    this.connectPromise = null;
    this.lastWarningAt = 0;
    this.memoryCache = new Map();
    this.inFlight = new Map();
  }

  logWarningOnce(message, error) {
    const now = Date.now();
    if (now - this.lastWarningAt >= LOG_THROTTLE_MS) {
      this.lastWarningAt = now;
      const detail = error?.message || error || '';
      console.warn(`[CacheService] ${message}${detail ? `: ${detail}` : ''}`);
    }
  }

  async ensureRedisClient() {
    if (!env.redisUrl) {
      return null;
    }

    if (this.redisClient && this.redisReady && this.redisClient.isReady) {
      return this.redisClient;
    }

    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.connectPromise = (async () => {
      try {
        if (!this.redisClient) {
          this.redisClient = createClient({
            url: env.redisUrl,
            disableOfflineQueue: true,
            socket: {
              connectTimeout: REDIS_CONNECT_TIMEOUT_MS,
              reconnectStrategy: (retries) => {
                if (retries > 3) {
                  return false;
                }
                return Math.min(retries * 200, 1000);
              },
            },
          });

          this.redisClient.on('ready', () => {
            this.redisReady = true;
          });

          this.redisClient.on('end', () => {
            this.redisReady = false;
          });

          this.redisClient.on('error', (err) => {
            this.redisReady = false;
            this.logWarningOnce('Redis error, falling back to bounded in-memory cache', err);
          });
        }

        if (!this.redisClient.isOpen) {
          await this.redisClient.connect();
        }
        this.redisReady = Boolean(this.redisClient.isReady);
        return this.redisReady ? this.redisClient : null;
      } catch (error) {
        this.redisReady = false;
        this.logWarningOnce('Redis connection failed, using bounded in-memory cache', error);
        return null;
      } finally {
        this.connectPromise = null;
      }
    })();

    return this.connectPromise;
  }

  getFromMemory(key) {
    const entry = this.memoryCache.get(key);
    if (!entry) {
      return null;
    }

    if (Date.now() >= entry.expiresAt) {
      this.memoryCache.delete(key);
      return null;
    }

    // Refresh insertion order to preserve LRU eviction semantics
    this.memoryCache.delete(key);
    this.memoryCache.set(key, entry);
    return entry.value;
  }

  setInMemory(key, value, ttlSeconds) {
    const effectiveTtl = Math.min(Number(ttlSeconds) || 0, FALLBACK_MAX_TTL_SECONDS);
    if (effectiveTtl <= 0) {
      return;
    }

    if (this.memoryCache.has(key)) {
      this.memoryCache.delete(key);
    } else if (this.memoryCache.size >= MAX_MEMORY_ENTRIES) {
      const oldestKey = this.memoryCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.memoryCache.delete(oldestKey);
      }
    }

    this.memoryCache.set(key, {
      value,
      expiresAt: Date.now() + effectiveTtl * 1000,
    });
  }

  async getCached(key) {
    if (!key) {
      return null;
    }

    const client = await this.ensureRedisClient();
    if (client) {
      try {
        const raw = await client.get(key);
        if (raw !== null && raw !== undefined) {
          return JSON.parse(raw);
        }
        return null;
      } catch (error) {
        this.redisReady = false;
        this.logWarningOnce(`Redis GET failed for key "${key}"`, error);
      }
    }

    return this.getFromMemory(key);
  }

  async setCached(key, value, ttlSeconds) {
    if (!key || value === undefined) {
      return;
    }

    const ttl = Math.max(0, Math.floor(Number(ttlSeconds) || 0));
    if (ttl <= 0) {
      return;
    }

    const client = await this.ensureRedisClient();
    if (client) {
      try {
        await client.set(key, JSON.stringify(value), { EX: ttl });
        return;
      } catch (error) {
        this.redisReady = false;
        this.logWarningOnce(`Redis SET failed for key "${key}"`, error);
      }
    }

    this.setInMemory(key, value, ttl);
  }

  async delCached(key) {
    if (!key) {
      return;
    }

    this.memoryCache.delete(key);

    const client = await this.ensureRedisClient();
    if (client) {
      try {
        await client.del(key);
      } catch (error) {
        this.redisReady = false;
        this.logWarningOnce(`Redis DEL failed for key "${key}"`, error);
      }
    }
  }

  async delByPrefix(prefix) {
    if (!prefix) {
      return;
    }

    for (const memKey of Array.from(this.memoryCache.keys())) {
      if (memKey.startsWith(prefix)) {
        this.memoryCache.delete(memKey);
      }
    }

    const client = await this.ensureRedisClient();
    if (client) {
      try {
        let cursor = '0';
        do {
          const reply = await client.scan(cursor, {
            MATCH: `${prefix}*`,
            COUNT: 100,
          });
          cursor = String(reply?.cursor ?? '0');
          const keys = Array.isArray(reply?.keys) ? reply.keys : [];
          if (keys.length > 0) {
            await client.del(keys);
          }
        } while (cursor !== '0');
      } catch (error) {
        this.redisReady = false;
        this.logWarningOnce(`Redis prefix invalidation failed for "${prefix}"`, error);
      }
    }
  }

  async withCache(key, ttlSeconds, fetcher) {
    if (typeof fetcher !== 'function') {
      throw new TypeError('withCache fetcher must be a function');
    }

    const ttl = Math.max(0, Math.floor(Number(ttlSeconds) || 0));
    if (ttl > 0 && key) {
      const cached = await this.getCached(key);
      if (cached !== null) {
        return cached;
      }
    }

    if (key && this.inFlight.has(key)) {
      return this.inFlight.get(key);
    }

    const flight = (async () => {
      try {
        const result = await fetcher();
        if (ttl > 0 && key && result !== undefined && result !== null) {
          await this.setCached(key, result, ttl);
        }
        return result;
      } finally {
        if (key) {
          this.inFlight.delete(key);
        }
      }
    })();

    if (key) {
      this.inFlight.set(key, flight);
    }

    return flight;
  }

  async closeCache() {
    this.inFlight.clear();
    this.memoryCache.clear();
    if (this.redisClient) {
      try {
        if (this.redisClient.isOpen) {
          await this.redisClient.quit();
        }
      } catch {
        try {
          this.redisClient.disconnect();
        } catch {
          // ignore disconnect errors during shutdown
        }
      } finally {
        this.redisClient = null;
        this.redisReady = false;
      }
    }
  }

  resetMemoryCache() {
    this.inFlight.clear();
    this.memoryCache.clear();
  }
}

export const cacheService = new CacheService();

export const getCached = (key) => cacheService.getCached(key);
export const setCached = (key, value, ttlSeconds) => cacheService.setCached(key, value, ttlSeconds);
export const delCached = (key) => cacheService.delCached(key);
export const delByPrefix = (prefix) => cacheService.delByPrefix(prefix);
export const withCache = (key, ttlSeconds, fetcher) => cacheService.withCache(key, ttlSeconds, fetcher);
export const closeCache = () => cacheService.closeCache();

export default cacheService;
