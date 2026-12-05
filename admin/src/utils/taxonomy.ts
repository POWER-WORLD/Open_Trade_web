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
 * Formats a compact, human-readable preview of a taxonomy list for directory and catalog tables.
 */
export function summarizeTaxonomyValues(
  values: unknown,
  fallback = 'None',
  maxVisible = 2,
): string {
  const normalized = normalizeTaxonomyValues(values, []);
  if (normalized.length === 0) {
    return fallback;
  }

  const visible = normalized.slice(0, maxVisible).join(', ');
  return normalized.length > maxVisible
    ? `${visible} +${normalized.length - maxVisible}`
    : visible;
}

/**
 * Formats a user-entered taxonomy tag into canonical lowercase underscore-delimited form.
 */
export function formatTaxonomySlug(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '_');
}

