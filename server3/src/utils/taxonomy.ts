/**
 * Canonical taxonomy normalization utilities for OpenedTrade Delivery backend.
 * Unifies all category/subcategory inputs into deduplicated, non-null string arrays.
 */

function splitTaxonomyString(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item ?? '').trim()).filter(Boolean);
      }
    } catch {
      // Fall through to comma-separated parsing if JSON parsing fails.
    }
  }

  return trimmed
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Normalizes a string, comma-separated list, JSON array string, or array of strings
 * into a deduplicated, trimmed, non-null string[].
 */
export function normalizeTaxonomyValues(input: unknown, fallback: readonly string[] = []): string[] {
  const collected: string[] = [];

  if (Array.isArray(input)) {
    for (const item of input) {
      if (typeof item === 'string') {
        collected.push(...splitTaxonomyString(item));
      } else if (item != null) {
        const text = String(item).trim();
        if (text) collected.push(text);
      }
    }
  } else if (typeof input === 'string') {
    collected.push(...splitTaxonomyString(input));
  } else if (input != null) {
    const text = String(input).trim();
    if (text) collected.push(text);
  }

  const deduped = Array.from(new Set(collected));
  if (deduped.length > 0) {
    return deduped;
  }

  return [...fallback];
}

export function normalizeCategories(input: unknown, fallback: readonly string[] = ['general']): string[] {
  return normalizeTaxonomyValues(input, fallback);
}

export function normalizeSubcategories(input: unknown, fallback: readonly string[] = []): string[] {
  return normalizeTaxonomyValues(input, fallback);
}

export function parseTaxonomyQueryParam(input: unknown): string[] {
  return normalizeTaxonomyValues(input, []);
}
