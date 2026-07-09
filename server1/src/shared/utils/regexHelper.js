/**
 * Escapes characters with special meaning in regular expressions
 * to prevent ReDoS and unintended query match injections.
 * @param {string} string
 * @returns {string}
 */
export const escapeRegex = (string) => {
  if (typeof string !== 'string') {
    return '';
  }
  return string.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
};
