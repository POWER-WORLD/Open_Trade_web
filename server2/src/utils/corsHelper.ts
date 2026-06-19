/**
 * Verifies if a given origin is allowed based on matching patterns.
 * Supports wildcard matching (e.g., https://*.vercel.app or https://*.onrender.com).
 *
 * @param origin - The origin header from the request
 * @param allowedOrigins - Array of allowed origin patterns
 * @returns boolean indicating if the origin is allowed
 */
export function isOriginAllowed(origin: string | undefined, allowedOrigins: string[]): boolean {
  if (!origin) return true; // Allows non-browser requests (like postman or mobile clients)

  return allowedOrigins.some((pattern) => {
    if (pattern === '*') return true;
    if (pattern.includes('*')) {
      // Escape regex special chars except *
      const regexString =
        '^' +
        pattern
          .replace(/[-\/\\^$+?.()|[\]{}]/g, '\\$&') // escape regex special chars
          .replace(/\\\*/g, '[a-zA-Z0-9-]+') +
        '$'; // replace * with alphanumeric subdomain regex
      const regex = new RegExp(regexString, 'i');
      return regex.test(origin);
    }
    return pattern.toLowerCase() === origin.toLowerCase();
  });
}
