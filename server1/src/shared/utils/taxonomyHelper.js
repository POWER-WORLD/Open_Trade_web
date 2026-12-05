/**
 * Canonical Taxonomy Normalization Utilities
 * Unifies all categories and subcategories inputs into non-null, deduplicated string arrays.
 */

const DEFAULT_FALLBACK_CATEGORIES = ['general'];

/**
 * Normalizes any scalar, comma-separated string, JSON array string, or array
 * into a deduplicated, trimmed array of non-empty strings.
 *
 * @param {...unknown} values
 * @returns {string[]}
 */
export const normalizeTaxonomyValues = (...values) => {
  const collected = [];
  const seen = new Set();

  const pushItem = (input) => {
    if (input === null || input === undefined) {
      return;
    }

    if (Array.isArray(input)) {
      input.forEach(pushItem);
      return;
    }

    if (typeof input === 'string') {
      const trimmed = input.trim();
      if (!trimmed) {
        return;
      }

      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            pushItem(parsed);
            return;
          }
        } catch {
          // Fall back to comma/scalar parsing when input is not valid JSON.
        }
      }

      trimmed
        .split(',')
        .map((segment) => segment.trim())
        .filter(Boolean)
        .forEach((segment) => {
          if (!seen.has(segment)) {
            seen.add(segment);
            collected.push(segment);
          }
        });
      return;
    }

    const normalized = String(input).trim();
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      collected.push(normalized);
    }
  };

  values.forEach(pushItem);
  return collected;
};

/**
 * Normalizes `categories` to a guaranteed non-null, non-empty string array.
 *
 * @param {unknown} input
 * @param {string[]} [fallback=['general']]
 * @returns {string[]}
 */
export const normalizeRequiredCategories = (input, fallback = DEFAULT_FALLBACK_CATEGORIES) => {
  const normalized = normalizeTaxonomyValues(input);
  if (normalized.length > 0) {
    return normalized;
  }
  return Array.isArray(fallback) && fallback.length > 0 ? [...fallback] : ['general'];
};

/**
 * Normalizes `subcategories` to a guaranteed non-null string array (empty by default).
 *
 * @param {unknown} input
 * @returns {string[]}
 */
export const normalizeSubcategories = (input) => normalizeTaxonomyValues(input);

/**
 * Normalizes both `categories` and `subcategories` on a taxonomy-bearing record.
 *
 * @param {{ categories?: unknown, subcategories?: unknown }} [source]
 * @param {{ requireCategoriesFallback?: boolean }} [options]
 * @returns {{ categories: string[], subcategories: string[] }}
 */
export const normalizeEntityTaxonomy = (source = {}, options = {}) => {
  const { requireCategoriesFallback = false } = options;
  return {
    categories: requireCategoriesFallback
      ? normalizeRequiredCategories(source?.categories)
      : normalizeTaxonomyValues(source?.categories),
    subcategories: normalizeSubcategories(source?.subcategories)
  };
};

/**
 * Parses an incoming query parameter (single value, comma-separated, or repeated params)
 * into a deduplicated string array for MongoDB `$in` filtering.
 *
 * @param {unknown} value
 * @returns {string[]}
 */
export const normalizeQueryTaxonomyFilter = (value) => normalizeTaxonomyValues(value);
