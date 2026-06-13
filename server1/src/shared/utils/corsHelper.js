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
  
  return allowedOrigins.some(pattern => {
    if (pattern === '*') return true;
    if (pattern.includes('*')) {
      // Escape regex special chars except *
      const regexString = '^' + pattern
        .replace(/[-\/\\^$+?.()|[\]{}]/g, '\\$&') // escape regex special chars
        .replace(/\\\*/g, '[a-zA-Z0-9-]+') + '$'; // replace * with alphanumeric subdomain regex
      const regex = new RegExp(regexString, 'i');
      return regex.test(origin);
    }
    return pattern === origin;
  });
};
