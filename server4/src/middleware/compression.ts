import type { NextFunction, Request, Response } from 'express';
import zlib from 'node:zlib';

const DEFAULT_THRESHOLD_BYTES = 1024;
const COMPRESSIBLE_CONTENT_TYPE_RE =
  /^(?:text\/|application\/(?:json|javascript|ecmascript|xml|x-ndjson)|image\/svg\+xml)/i;

function selectEncoding(acceptEncodingHeader: string | string[] | undefined): 'gzip' | 'deflate' | null {
  if (!acceptEncodingHeader) {
    return null;
  }
  const raw = Array.isArray(acceptEncodingHeader)
    ? acceptEncodingHeader.join(',')
    : acceptEncodingHeader;
  const lowered = raw.toLowerCase();

  if (lowered.includes('gzip')) {
    return 'gzip';
  }
  if (lowered.includes('deflate')) {
    return 'deflate';
  }
  return null;
}

function appendVaryAcceptEncoding(res: Response): void {
  const existing = res.getHeader('Vary');
  if (!existing) {
    res.setHeader('Vary', 'Accept-Encoding');
    return;
  }
  const current = Array.isArray(existing) ? existing.join(', ') : String(existing);
  if (!current.toLowerCase().includes('accept-encoding')) {
    res.setHeader('Vary', `${current}, Accept-Encoding`);
  }
}

function isCompressibleResponse(res: Response): boolean {
  if (res.statusCode === 204 || res.statusCode === 304) {
    return false;
  }
  if (res.getHeader('Content-Encoding')) {
    return false;
  }
  const cacheControl = res.getHeader('Cache-Control');
  if (cacheControl && String(cacheControl).toLowerCase().includes('no-transform')) {
    return false;
  }
  const contentType = res.getHeader('Content-Type');
  if (!contentType) {
    return false;
  }
  return COMPRESSIBLE_CONTENT_TYPE_RE.test(String(contentType).split(';')[0].trim());
}

/**
 * Zero-dependency Node zlib gzip/deflate compression middleware.
 */
export function compressionMiddleware(thresholdBytes: number = DEFAULT_THRESHOLD_BYTES) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.method === 'HEAD') {
      next();
      return;
    }

    const encoding = selectEncoding(req.headers['accept-encoding']);
    if (!encoding) {
      next();
      return;
    }

    const originalWrite = res.write.bind(res) as (...args: any[]) => boolean;
    const originalEnd = res.end.bind(res) as (...args: any[]) => Response;
    const chunks: Buffer[] = [];
    let bypassed = false;

    const flushRawChunks = () => {
      for (const chunk of chunks) {
        originalWrite(chunk);
      }
      chunks.length = 0;
    };

    (res as any).write = (chunk: any, encodingArg?: any, callback?: any): boolean => {
      if (bypassed) {
        return originalWrite(chunk, encodingArg, callback);
      }
      if (chunk !== undefined && chunk !== null) {
        const buf = Buffer.isBuffer(chunk)
          ? chunk
          : Buffer.from(String(chunk), typeof encodingArg === 'string' ? (encodingArg as BufferEncoding) : 'utf8');
        chunks.push(buf);
      }
      if (typeof encodingArg === 'function') {
        encodingArg();
      } else if (typeof callback === 'function') {
        callback();
      }
      return true;
    };

    (res as any).end = (chunk?: any, encodingArg?: any, callback?: any): Response => {
      const cb = typeof chunk === 'function'
        ? chunk
        : typeof encodingArg === 'function'
          ? encodingArg
          : typeof callback === 'function'
            ? callback
            : undefined;

      if (bypassed) {
        return originalEnd(chunk, encodingArg, callback);
      }

      if (chunk !== undefined && chunk !== null && typeof chunk !== 'function') {
        const buf = Buffer.isBuffer(chunk)
          ? chunk
          : Buffer.from(String(chunk), typeof encodingArg === 'string' ? (encodingArg as BufferEncoding) : 'utf8');
        chunks.push(buf);
      }

      const body = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks);
      chunks.length = 0;

      if (body.length < thresholdBytes || !isCompressibleResponse(res)) {
        bypassed = true;
        if (body.length > 0) {
          return originalEnd(body, cb);
        }
        return originalEnd(cb);
      }

      const compressFn = encoding === 'gzip' ? zlib.gzip : zlib.deflate;
      compressFn(body, (err, compressed) => {
        if (err || !compressed) {
          bypassed = true;
          flushRawChunks();
          originalEnd(body, cb);
          return;
        }

        appendVaryAcceptEncoding(res);
        res.setHeader('Content-Encoding', encoding);
        res.setHeader('Content-Length', String(compressed.length));
        bypassed = true;
        originalEnd(compressed, cb);
      });

      return res;
    };

    next();
  };
}
