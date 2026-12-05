import { escapeRegex } from './query';

export type TaxonomyField = 'categories' | 'subcategories';

function pushNormalizedEntries(target: string[], seen: Set<string>, entries: unknown[]): void {
  for (const entry of entries) {
    if (entry === null || entry === undefined) {
      continue;
    }
    const text = String(entry).trim();
    if (!text || seen.has(text)) {
      continue;
    }
    seen.add(text);
    target.push(text);
  }
}

function parseRawString(raw: string): unknown[] {
  const trimmed = raw.trim();
  if (!trimmed) {
    return [];
  }

  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      // Fall through to comma-separated parsing if JSON parsing fails.
    }
  }

  return trimmed.split(',');
}

/**
 * Normalizes single, comma-separated, JSON-array, or array taxonomy inputs into
 * a deduplicated, non-null string array.
 */
export function normalizeTaxonomyValues(value: unknown, fallback: readonly string[] = []): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === 'string') {
        pushNormalizedEntries(result, seen, parseRawString(item));
      } else {
        pushNormalizedEntries(result, seen, [item]);
      }
    }
  } else if (typeof value === 'string') {
    pushNormalizedEntries(result, seen, parseRawString(value));
  }

  if (result.length === 0 && fallback.length > 0) {
    pushNormalizedEntries(result, seen, [...fallback]);
  }

  return result;
}

/**
 * Parses `categories` or `subcategories` query parameters from Express requests,
 * supporting single values, comma-separated lists, JSON arrays, or repeated params.
 */
export function parseTaxonomyFilterParam(value: unknown): string[] {
  return normalizeTaxonomyValues(value, []);
}

/**
 * Builds case-insensitive exact-match MongoDB filter clauses for an array taxonomy field.
 */
export function buildTaxonomyFilterClauses(
  field: TaxonomyField,
  values: readonly string[],
): Record<string, unknown>[] {
  return values
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => ({
      [field]: { $regex: `^${escapeRegex(entry)}$`, $options: 'i' },
    }));
}

/**
 * Checks whether an entity's taxonomy array overlaps with any filter value (case-insensitive).
 */
export function matchesTaxonomyOverlap(itemValues: unknown, filterValues: readonly string[]): boolean {
  if (filterValues.length === 0) {
    return true;
  }

  const normalizedFilter = new Set(filterValues.map((value) => value.trim().toLowerCase()).filter(Boolean));
  if (normalizedFilter.size === 0) {
    return true;
  }

  const normalizedItemValues = normalizeTaxonomyValues(itemValues, []);
  return normalizedItemValues.some((value) => normalizedFilter.has(value.toLowerCase()));
}

