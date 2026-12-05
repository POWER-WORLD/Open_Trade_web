/**
 * Shared taxonomy normalization and formatting helpers.
 * Enforces non-null string[] representation for `categories` and `subcategories`.
 */

/**
 * Normalizes a single string, comma-separated string, JSON array string, or array
 * into a deduplicated, trimmed, non-null string array.
 */
export function normalizeTaxonomyValues(
  value: unknown,
  fallback: string[] = [],
): string[] {
  const collected: string[] = [];

  const pushTokens = (input: unknown): void => {
    if (input === null || input === undefined) {
      return;
    }

    if (Array.isArray(input)) {
      for (const entry of input) {
        pushTokens(entry);
      }
      return;
    }

    if (typeof input === "string") {
      const trimmed = input.trim();
      if (!trimmed) {
        return;
      }

      if (trimmed.startsWith("[")) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            pushTokens(parsed);
            return;
          }
        } catch {
          // Fall through to comma splitting
        }
      }

      for (const part of trimmed.split(",")) {
        const cleanPart = part.trim();
        if (cleanPart) {
          collected.push(cleanPart);
        }
      }
      return;
    }

    const asText = String(input).trim();
    if (asText && asText !== "[object Object]") {
      collected.push(asText);
    }
  };

  pushTokens(value);

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const item of collected) {
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }

  return unique.length > 0 ? unique : [...fallback];
}

export function toTaxonomyKey(value?: string): string {
  return (value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function formatTaxonomyLabel(value?: string): string {
  if (!value) {
    return "";
  }
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function getPrimaryTaxonomyValue(
  values: unknown,
  fallback = "",
): string {
  const normalized = normalizeTaxonomyValues(values);
  return normalized[0] || fallback;
}
