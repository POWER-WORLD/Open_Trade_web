export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
  hasPaginationParams: boolean;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  pages: number;
}

/**
 * Escapes regex metacharacters in user search inputs to prevent ReDoS / invalid regex errors.
 */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function cleanQueryString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function parsePagination(
  query: Record<string, unknown>,
  options: { defaultLimit?: number; maxLimit?: number } = {},
): PaginationParams {
  const defaultLimit = options.defaultLimit ?? 25;
  const maxLimit = options.maxLimit ?? 200;

  const hasPage = query.page !== undefined && String(query.page).trim() !== '';
  const hasLimit = query.limit !== undefined && String(query.limit).trim() !== '';
  const hasPaginationParams = hasPage || hasLimit;

  const parsedPage = Number.parseInt(String(query.page ?? '1'), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const parsedLimit = Number.parseInt(String(query.limit ?? defaultLimit), 10);
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0
    ? Math.min(maxLimit, parsedLimit)
    : defaultLimit;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    hasPaginationParams,
  };
}

export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  const safeLimit = Math.max(1, limit);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  return {
    total,
    page,
    limit: safeLimit,
    totalPages,
    pages: totalPages,
  };
}

export function paginateArray<T>(items: T[], page: number, limit: number): {
  items: T[];
  meta: PaginationMeta;
} {
  const meta = buildPaginationMeta(items.length, page, limit);
  const start = (page - 1) * meta.limit;
  return {
    items: items.slice(start, start + meta.limit),
    meta,
  };
}

export function matchesSearchTerms(fields: unknown[], search: string): boolean {
  const needle = search.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  for (const field of fields) {
    if (field === null || field === undefined) {
      continue;
    }
    if (Array.isArray(field)) {
      if (field.some((entry) => String(entry ?? '').toLowerCase().includes(needle))) {
        return true;
      }
      continue;
    }
    if (String(field).toLowerCase().includes(needle)) {
      return true;
    }
  }

  return false;
}
