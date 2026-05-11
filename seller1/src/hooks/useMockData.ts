import { useState, useEffect } from 'react';
import { mockData } from '@/services/mockData';

type SortConfig = { field?: string; direction?: 'asc' | 'desc' };

export const useMockData = (resource: string, filters: Record<string, any> = {}, sort: SortConfig = {}, page = 1, limit = 10) => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 600));

        let result = [...((mockData as Record<string, any[]>)[resource] || [])];

        // Apply filters (basic implementation)
        if (Object.keys(filters).length > 0) {
          result = result.filter((item) => {
            return Object.entries(filters).every(([key, value]) => {
              if (!value) return true;
              if (key === 'search') {
                // Search across all string fields
                return Object.values(item).some((val) =>
                  String(val).toLowerCase().includes(String(value).toLowerCase())
                );
              }
              return String((item as Record<string, any>)[key]) === String(value);
            });
          });
        }

        // Apply sorting
        if (sort.field) {
          result.sort((a: Record<string, any>, b: Record<string, any>) => {
            const field = sort.field as string;
            if (a[field] < b[field]) return sort.direction === 'asc' ? -1 : 1;
            if (a[field] > b[field]) return sort.direction === 'asc' ? 1 : -1;
            return 0;
          });
        }

        setTotal(result.length);

        // Apply pagination
        const start = (page - 1) * limit;
        const end = start + limit;
        setData(result.slice(start, end));

      } catch (error) {
        console.error("Mock data error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [resource, JSON.stringify(filters), JSON.stringify(sort), page, limit]);

  return { data, loading, total };
};