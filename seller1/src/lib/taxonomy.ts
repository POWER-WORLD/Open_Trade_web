/**
 * Canonical Taxonomy Normalization Utilities for Seller Frontend
 * Unifies all categories and subcategories into non-null, deduplicated string arrays.
 */

export const DEFAULT_CATEGORIES: string[] = ['general'];

/**
 * Normalizes any scalar, comma-separated string, JSON array string, or array
 * into a deduplicated, trimmed array of non-empty strings.
 */
export const normalizeTaxonomyValues = (...values: unknown[]): string[] => {
  const collected: string[] = [];
  const seen = new Set<string>();

  const pushItem = (input: unknown): void => {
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
          const parsed: unknown = JSON.parse(trimmed);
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
 */
export const normalizeRequiredCategories = (
  input: unknown,
  fallback: string[] = DEFAULT_CATEGORIES
): string[] => {
  const normalized = normalizeTaxonomyValues(input);
  if (normalized.length > 0) {
    return normalized;
  }
  return Array.isArray(fallback) && fallback.length > 0 ? [...fallback] : ['general'];
};

/**
 * Normalizes `subcategories` to a guaranteed non-null string array (empty by default).
 */
export const normalizeSubcategories = (input: unknown): string[] => normalizeTaxonomyValues(input);

/**
 * Formats a taxonomy string array into a human-readable comma-separated string.
 */
export const formatTaxonomyList = (input: unknown, emptyFallback = '—'): string => {
  const values = normalizeTaxonomyValues(input);
  return values.length > 0 ? values.join(', ') : emptyFallback;
};

/**
 * Converts a snake_case or slug identifier into Title Case label text.
 */
export const toReadableTaxonomyLabel = (value = ''): string =>
  String(value)
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

