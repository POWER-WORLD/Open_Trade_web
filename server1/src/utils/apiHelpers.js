import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { AppError } from '../shared/base/AppError.js';

const COMPRESSIBLE_CONTENT_TYPE_RE =
  /^(?:text\/|application\/(?:json|javascript|xml|x-javascript)|.*\+(?:json|xml))/i;
const DEFAULT_COMPRESSION_THRESHOLD = 1024;
const MAX_RATE_LIMIT_KEYS = 10000;

/**
 * Parses Accept-Encoding and creates built-in zlib response compression middleware
 * without requiring external npm packages.
 *
 * @param {{ threshold?: number }} [options]
 */
export function createCompressionMiddleware({ threshold = DEFAULT_COMPRESSION_THRESHOLD } = {}) {
  return (req, res, next) => {
    const existingVary = res.getHeader('Vary');
    if (!existingVary) {
      res.setHeader('Vary', 'Accept-Encoding');
    } else if (!String(existingVary).toLowerCase().includes('accept-encoding')) {
      res.setHeader('Vary', `${existingVary}, Accept-Encoding`);
    }

    if (req.method === 'HEAD') {
      return next();
    }

    const acceptEncoding = String(req.headers['accept-encoding'] || '').toLowerCase();
    const encoding = acceptEncoding.includes('br')
      ? 'br'
      : acceptEncoding.includes('gzip')
        ? 'gzip'
        : null;

    if (!encoding) {
      return next();
    }

    const chunks = [];
    let totalBytes = 0;
    let bypassed = false;

    const originalWrite = res.write.bind(res);
    const originalEnd = res.end.bind(res);

    const shouldSkipCompression = () => {
      if (res.statusCode < 200 || res.statusCode === 204 || res.statusCode === 304) return true;
      if (res.getHeader('Content-Encoding')) return true;
      const cacheControl = String(res.getHeader('Cache-Control') || '');
      if (/no-transform/i.test(cacheControl)) return true;
      const contentType = String(res.getHeader('Content-Type') || '');
      if (contentType && !COMPRESSIBLE_CONTENT_TYPE_RE.test(contentType.split(';')[0].trim())) {
        return true;
      }
      return false;
    };

    const flushRawChunks = () => {
      for (const chunk of chunks) {
        originalWrite(chunk);
      }
      chunks.length = 0;
    };

    res.write = (chunk, enc, cb) => {
      if (bypassed) {
        return originalWrite(chunk, enc, cb);
      }

      if (shouldSkipCompression()) {
        bypassed = true;
        flushRawChunks();
        return originalWrite(chunk, enc, cb);
      }

      if (chunk !== undefined && chunk !== null) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof enc === 'string' ? enc : 'utf8');
        chunks.push(buf);
        totalBytes += buf.length;
      }

      if (typeof enc === 'function') enc();
      else if (typeof cb === 'function') cb();
      return true;
    };

    res.end = (chunk, enc, cb) => {
      if (typeof chunk === 'function') {
        cb = chunk;
        chunk = undefined;
        enc = undefined;
      } else if (typeof enc === 'function') {
        cb = enc;
        enc = undefined;
      }

      if (bypassed) {
        return originalEnd(chunk, enc, cb);
      }

      if (chunk !== undefined && chunk !== null) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof enc === 'string' ? enc : 'utf8');
        chunks.push(buf);
        totalBytes += buf.length;
      }

      if (totalBytes < threshold || shouldSkipCompression()) {
        bypassed = true;
        if (chunks.length === 0) {
          return originalEnd(undefined, undefined, cb);
        }
        const rawBody = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks);
        chunks.length = 0;
        return originalEnd(rawBody, undefined, cb);
      }

      const rawBuffer = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks);
      chunks.length = 0;

      const onCompressed = (err, compressed) => {
        if (err || !compressed || compressed.length >= rawBuffer.length) {
          return originalEnd(rawBuffer, undefined, cb);
        }
        res.removeHeader('Content-Length');
        res.setHeader('Content-Encoding', encoding);
        res.setHeader('Content-Length', compressed.length);
        return originalEnd(compressed, undefined, cb);
      };

      if (encoding === 'br') {
        zlib.brotliCompress(
          rawBuffer,
          { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } },
          onCompressed
        );
      } else {
        zlib.gzip(rawBuffer, { level: 6 }, onCompressed);
      }

      return res;
    };

    return next();
  };
}

/**
 * Lightweight bounded in-memory sliding-window rate limiter without external dependencies.
 *
 * @param {{ windowMs?: number, max?: number, keyPrefix?: string }} [options]
 */
export function createRateLimiter({ windowMs = 60000, max = 30, keyPrefix = 'rl' } = {}) {
  /** @type {Map<string, number[]>} */
  const buckets = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const cutoff = now - windowMs;
    const ip = req.ip || req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;

    let timestamps = buckets.get(key) || [];
    timestamps = timestamps.filter((ts) => ts > cutoff);

    if (timestamps.length >= max) {
      const oldest = timestamps[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      res.setHeader('RateLimit-Limit', String(max));
      res.setHeader('RateLimit-Remaining', '0');
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        status: 'error',
        message: 'Too many requests. Please try again later.'
      });
    }

    timestamps.push(now);
    if (!buckets.has(key) && buckets.size >= MAX_RATE_LIMIT_KEYS) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey !== undefined) {
        buckets.delete(oldestKey);
      }
    }
    buckets.set(key, timestamps);

    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, max - timestamps.length)));
    return next();
  };
}

/**
 * Marks response non-cacheable for auth, financial, and internal endpoints.
 */
export function noStoreMiddleware(req, res, next) {
  res.setHeader('Cache-Control', 'private, no-store');
  next();
}

/**
 * Sends JSON payload with ETag and Cache-Control, returning 304 on If-None-Match hit.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {unknown} payload
 * @param {{ maxAge?: number, mustRevalidate?: boolean }} [options]
 */
export function sendWithETag(req, res, payload, { maxAge = 30, mustRevalidate = true } = {}) {
  const serialized = JSON.stringify(payload);
  const hash = crypto.createHash('sha1').update(serialized).digest('base64url');
  const etag = `"${hash}"`;

  const cacheHeader =
    maxAge <= 0
      ? 'private, no-cache'
      : `private, max-age=${maxAge}${mustRevalidate ? ', must-revalidate' : ''}`;

  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', cacheHeader);

  const ifNoneMatch = String(req.headers['if-none-match'] || '').trim();
  if (ifNoneMatch && ifNoneMatch.split(',').map((s) => s.trim()).includes(etag)) {
    return res.status(304).end();
  }

  return res.type('application/json').send(serialized);
}

/**
 * Backward-compatible opt-in pagination parser.
 * Pagination is enabled only when page or limit query parameters are supplied,
 * preserving legacy unpaginated response contracts when omitted.
 *
 * @param {Record<string, any>} [query]
 * @param {{ defaultLimit?: number, maxLimit?: number }} [options]
 */
export function parsePaginationParams(query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const hasPage = query?.page !== undefined && query?.page !== null && String(query.page).trim() !== '';
  const hasLimit = query?.limit !== undefined && query?.limit !== null && String(query.limit).trim() !== '';

  if (!hasPage && !hasLimit) {
    return { enabled: false, page: 1, limit: 0, skip: 0 };
  }

  const parsedPage = Number.parseInt(String(query.page ?? '1'), 10);
  const parsedLimit = Number.parseInt(String(query.limit ?? defaultLimit), 10);

  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(maxLimit, parsedLimit) : defaultLimit;
  const skip = (page - 1) * limit;

  return { enabled: true, page, limit, skip };
}

/**
 * Builds deterministic pagination metadata object.
 *
 * @param {{ page: number, limit: number, total: number }} params
 */
export function buildPaginationMeta({ page, limit, total }) {
  const safeLimit = Math.max(1, limit);
  return {
    page,
    limit: safeLimit,
    total,
    totalPages: Math.max(1, Math.ceil(total / safeLimit))
  };
}

/**
 * Resolves and strictly enforces seller/shop tenant ownership against JWT auth claims.
 * Rejects mismatched client-supplied shop_id/provider_id overrides with 403.
 *
 * @param {{ auth?: Record<string, any>, requestedShopId?: unknown, lookupShopBySellerId?: (sellerId: string) => Promise<string | null> }} params
 * @returns {Promise<string | null>}
 */
export async function resolveAuthorizedShopId({ auth = {}, requestedShopId, lookupShopBySellerId } = {}) {
  const authShopId = auth?.shop_id ? String(auth.shop_id).trim() : '';
  const sellerId = auth?.seller_id || auth?.user_id ? String(auth.seller_id || auth.user_id).trim() : '';
  const requested = requestedShopId ? String(requestedShopId).trim() : '';

  if (authShopId) {
    if (requested && requested !== authShopId) {
      throw new AppError(403, 'Forbidden: requested shop does not belong to authenticated seller');
    }
    return authShopId;
  }

  if (!sellerId || typeof lookupShopBySellerId !== 'function') {
    if (requested) {
      throw new AppError(403, 'Forbidden: cannot verify shop ownership');
    }
    return null;
  }

  const ownedShopId = await lookupShopBySellerId(sellerId);
  if (!ownedShopId) {
    if (requested) {
      throw new AppError(403, 'Forbidden: requested shop does not belong to authenticated seller');
    }
    return null;
  }

  if (requested && requested !== String(ownedShopId).trim()) {
    throw new AppError(403, 'Forbidden: requested shop does not belong to authenticated seller');
  }

  return String(ownedShopId).trim();
}
