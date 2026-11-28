import Redis from 'ioredis';

import { env } from './env';
import { logger } from './logger';

type MemoryCacheEntry<T> = {
  value: T;
  expiresAt: number;
};

const MAX_MEMORY_ENTRIES = 500;

/**
 * Unified cache manager supporting optional Redis (`REDIS_URL`) with a bounded
 * in-memory LRU-like fallback and single-flight promise coalescing to eliminate
 * cache stampedes under concurrent misses.
 */
class CacheService {
  private redis: Redis | null = null;
  private redisReady = false;
  private readonly memoryCache = new Map<string, MemoryCacheEntry<unknown>>();
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor() {
    if (env.redisUrl) {
      this.initializeRedis(env.redisUrl);
    }
  }

  private initializeRedis(redisUrl: string): void {
    try {
      this.redis = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        connectTimeout: 3000,
      });

      this.redis.on('ready', () => {
        this.redisReady = true;
        logger.info('[Cache] Redis connected and ready.');
      });

      this.redis.on('error', (err) => {
        this.redisReady = false;
        logger.warn({ err: err.message }, '[Cache] Redis error, falling back to in-memory cache.');
      });

      this.redis.on('close', () => {
        this.redisReady = false;
      });

      void this.redis.connect().catch((err: unknown) => {
        this.redisReady = false;
        logger.warn(
          { err: err instanceof Error ? err.message : String(err) },
          '[Cache] Redis initial connection failed, using in-memory fallback.',
        );
      });
    } catch (err) {
      this.redis = null;
      this.redisReady = false;
      logger.warn(
        { err: err instanceof Error ? err.message : String(err) },
        '[Cache] Failed to initialize Redis client, using in-memory fallback.',
      );
    }
  }

  private setMemory<T>(key: string, value: T, ttlMs: number): void {
    if (ttlMs <= 0) {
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
      expiresAt: Date.now() + ttlMs,
    });
  }

  private getMemory<T>(key: string): T | null {
    const entry = this.memoryCache.get(key);
    if (!entry) {
      return null;
    }

    if (Date.now() >= entry.expiresAt) {
      this.memoryCache.delete(key);
      return null;
    }

    // Refresh insertion order for LRU eviction
    this.memoryCache.delete(key);
    this.memoryCache.set(key, entry);
    return entry.value as T;
  }

  public async get<T>(key: string): Promise<T | null> {
    const memValue = this.getMemory<T>(key);
    if (memValue !== null) {
      return memValue;
    }

    if (this.redis && this.redisReady) {
      try {
        const raw = await this.redis.get(key);
        if (raw) {
          const parsed = JSON.parse(raw) as T;
          return parsed;
        }
      } catch (err) {
        logger.warn({ err: err instanceof Error ? err.message : String(err), key }, '[Cache] Redis GET failed');
      }
    }

    return null;
  }

  public async set<T>(key: string, value: T, ttlMs: number): Promise<void> {
    if (ttlMs <= 0) {
      return;
    }

    this.setMemory(key, value, ttlMs);

    if (this.redis && this.redisReady) {
      try {
        const ttlSeconds = Math.max(1, Math.ceil(ttlMs / 1000));
        await this.redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
      } catch (err) {
        logger.warn({ err: err instanceof Error ? err.message : String(err), key }, '[Cache] Redis SET failed');
      }
    }
  }

  /**
   * Returns cached data if fresh, otherwise executes `loader` once across concurrent callers
   * (single-flight coalescing) and stores the result.
   */
  public async getOrSet<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
    if (ttlMs > 0) {
      const memHit = this.getMemory<T>(key);
      if (memHit !== null) {
        return memHit;
      }
    }

    const existingFlight = this.inFlight.get(key) as Promise<T> | undefined;
    if (existingFlight) {
      return existingFlight;
    }

    const flight = (async () => {
      try {
        if (ttlMs > 0 && this.redis && this.redisReady) {
          try {
            const raw = await this.redis.get(key);
            if (raw) {
              const parsed = JSON.parse(raw) as T;
              this.setMemory(key, parsed, ttlMs);
              return parsed;
            }
          } catch {
            // Fall through to authoritative loader
          }
        }

        const value = await loader();
        if (ttlMs > 0) {
          await this.set(key, value, ttlMs);
        }
        return value;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, flight);
    return flight;
  }

  public async del(key: string): Promise<void> {
    this.memoryCache.delete(key);
    if (this.redis && this.redisReady) {
      try {
        await this.redis.del(key);
      } catch (err) {
        logger.warn({ err: err instanceof Error ? err.message : String(err), key }, '[Cache] Redis DEL failed');
      }
    }
  }

  public async delByPrefix(prefix: string): Promise<void> {
    for (const key of this.memoryCache.keys()) {
      if (key.startsWith(prefix)) {
        this.memoryCache.delete(key);
      }
    }

    if (this.redis && this.redisReady) {
      try {
        let cursor = '0';
        do {
          const [nextCursor, keys] = await this.redis.scan(cursor, 'MATCH', `${prefix}*`, 'COUNT', 100);
          cursor = nextCursor;
          if (keys.length > 0) {
            await this.redis.del(...keys);
          }
        } while (cursor !== '0');
      } catch (err) {
        logger.warn({ err: err instanceof Error ? err.message : String(err), prefix }, '[Cache] Redis prefix invalidation failed');
      }
    }
  }

  public clearMemory(): void {
    this.memoryCache.clear();
  }

  public getRedisClient(): Redis | null {
    return this.redis;
  }

  public isRedisReady(): boolean {
    return this.redisReady;
  }

  public async disconnect(): Promise<void> {
    this.inFlight.clear();
    this.memoryCache.clear();
    if (this.redis) {
      try {
        await this.redis.quit();
      } catch {
        this.redis.disconnect();
      }
      this.redis = null;
      this.redisReady = false;
    }
  }
}

export const cacheService = new CacheService();
