/**
 * Cache of compiled wildcard origin RegExp instances to avoid per-request compilation.
 */
const wildcardRegexCache = new Map();
const MAX_WILDCARD_REGEX_CACHE = 200;

function getWildcardRegex(pattern) {
  let cached = wildcardRegexCache.get(pattern);
  if (cached) {
    return cached;
  }

  const escapedParts = pattern
    .split('*')
    .map((part) => part.replace(/[-/\\^$+?.()|[\]{}]/g, '\\$&'));
  const regexString = `^${escapedParts.join('[a-zA-Z0-9-]+')}$`;
  cached = new RegExp(regexString, 'i');

  if (wildcardRegexCache.size >= MAX_WILDCARD_REGEX_CACHE) {
    const oldestKey = wildcardRegexCache.keys().next().value;
    if (oldestKey !== undefined) {
      wildcardRegexCache.delete(oldestKey);
    }
  }
  wildcardRegexCache.set(pattern, cached);
  return cached;
}

/**
 * Verifies if a given origin is allowed based on matching patterns.
 * Supports wildcard matching (e.g., https://*.vercel.app or https://*.onrender.com).
 *
 * @param {string|undefined} origin - The origin header from the request
 * @param {string[]} allowedOrigins - Array of allowed origin patterns
 * @returns {boolean}
 */
export const isOriginAllowed = (origin, allowedOrigins) => {
  if (!origin) return true; // Allows non-browser requests (like postman or mobile clients if appropriate)

  return allowedOrigins.some((pattern) => {
    if (pattern === '*') return true;
    if (pattern.includes('*')) {
      return getWildcardRegex(pattern).test(origin);
    }
    return pattern === origin;
  });
};
