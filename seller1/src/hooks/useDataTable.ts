import { useState, useCallback } from 'react';

interface PaginationState {
  page: number;
  limit: number;
  total: number;
}

interface SortState {
  key: string;
  direction: 'asc' | 'desc';
}

export function useDataTable<TFilters extends Record<string, any>>(
  defaultFilters: TFilters,
  defaultLimit = 10
) {
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState<TFilters>(defaultFilters);
  const [sort, setSort] = useState<SortState | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: defaultLimit,
    total: 0,
  });

  const handleSearchSubmit = useCallback((e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSearch(searchInput.trim());
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [searchInput]);

  const handleFilterChange = useCallback(<K extends keyof TFilters>(key: K, value: TFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const handleSort = useCallback((key: string) => {
    setSort((prev) => {
      if (prev && prev.key === key) {
        return {
          key,
          direction: prev.direction === 'asc' ? 'desc' : 'asc',
        };
      }
      return { key, direction: 'asc' };
    });
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters);
    setSearch('');
    setSearchInput('');
    setSort(null);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [defaultFilters]);

  return {
    search,
    searchInput,
    setSearchInput,
    handleSearchSubmit,
    filters,
    handleFilterChange,
    setFilters,
    sort,
    setSort,
    handleSort,
    pagination,
    setPagination,
    handlePageChange,
    resetFilters,
  };
}

export default useDataTable;
