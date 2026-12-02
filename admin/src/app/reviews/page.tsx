"use client";

import { useEffect, useMemo, useState } from 'react';
import { Star, Search, RefreshCw, AlertCircle } from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { CardGridSkeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { adminFetchJson, buildAdminQueryUrl, extractPaginatedList } from '@/lib/adminClient';

interface ReviewRecord {
  review_id?: string;
  buyer_id?: string;
  shop_id?: string;
  product_id?: string;
  service_id?: string;
  review_rating?: number;
  review_title?: string;
  review_description?: string;
  review_status?: string;
  review_target_type?: string;
  review_target_id?: string;
  review_created_at?: string;
  review_updated_at?: string;
}

const PAGE_SIZE = 24;

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebouncedValue(searchTerm, 300);
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isServerPaginated, setIsServerPaginated] = useState(false);
  const [serverSummary, setServerSummary] = useState<{ avgRating?: number } | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadReviews = async () => {
      setIsLoading(true);
      setError('');
      try {
        const url = buildAdminQueryUrl('/api/admin/reviews', {
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch,
          targetType: typeFilter !== 'all' ? typeFilter : undefined,
        });

        const payload = await adminFetchJson<unknown>(url, {
          signal: controller.signal,
          bypassCache: reloadToken > 0,
        });

        if (controller.signal.aborted) return;

        const parsed = extractPaginatedList<ReviewRecord>(
          payload,
          ['reviews', 'items'],
          page,
          PAGE_SIZE
        );

        setReviews(parsed.items);
        setTotalItems(parsed.total);
        setTotalPages(parsed.totalPages);
        setIsServerPaginated(parsed.isPaginated);
        setServerSummary((parsed.summary as { avgRating?: number } | undefined) ?? null);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setReviews([]);
        setTotalItems(0);
        setTotalPages(1);
        setServerSummary(null);
        setError(err instanceof Error ? err.message : 'Unable to load reviews.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadReviews();
    return () => controller.abort();
  }, [page, debouncedSearch, typeFilter, reloadToken]);

  const filteredReviews = useMemo(() => {
    if (isServerPaginated) {
      return reviews;
    }

    let result = reviews;
    if (typeFilter !== 'all') {
      result = result.filter((r) => {
        const targetType = r.review_target_type || (r.product_id ? 'product' : r.service_id ? 'service' : r.shop_id ? 'shop' : '');
        return targetType.toLowerCase() === typeFilter.toLowerCase();
      });
    }
    const query = debouncedSearch.trim().toLowerCase();
    if (query) {
      result = result.filter((r) => {
        const desc = (r.review_description || '').toLowerCase();
        const title = (r.review_title || '').toLowerCase();
        const reviewer = (r.buyer_id || '').toLowerCase();
        const target = (r.review_target_id || r.product_id || r.service_id || r.shop_id || '').toLowerCase();
        return desc.includes(query) || title.includes(query) || reviewer.includes(query) || target.includes(query);
      });
    }
    return result;
  }, [reviews, isServerPaginated, typeFilter, debouncedSearch]);

  const visibleReviews = useMemo(() => {
    if (isServerPaginated) {
      return filteredReviews;
    }
    const start = (page - 1) * PAGE_SIZE;
    return filteredReviews.slice(start, start + PAGE_SIZE);
  }, [filteredReviews, isServerPaginated, page]);

  const effectiveTotalItems = isServerPaginated ? totalItems : filteredReviews.length;
  const effectiveTotalPages = isServerPaginated
    ? totalPages
    : Math.max(1, Math.ceil(filteredReviews.length / PAGE_SIZE));

  const avgRating = useMemo(() => {
    if (typeof serverSummary?.avgRating === 'number') {
      return serverSummary.avgRating.toFixed(1);
    }
    if (reviews.length === 0) return '0';
    const sum = reviews.reduce((acc, r) => acc + (Number(r.review_rating) || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews, serverSummary]);

  return (
    <div className="space-y-6">
      <SectionHeader
        breadcrumbs={[{ label: 'Reviews' }]}
        icon={Star}
        title="Reviews & Ratings Moderation"
        subtitle="Audit product, service, and shop reviews submitted by marketplace buyers."
        badge={
          <span className="rounded-full bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-xs font-semibold text-zinc-700">
            {effectiveTotalItems.toLocaleString()} total
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                placeholder="Search comments, reviewer, target..."
                className="w-full sm:w-64 rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-4 text-xs sm:text-sm text-zinc-900 shadow-xs transition-all focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 placeholder:text-zinc-400"
              />
            </div>
            <button
              type="button"
              onClick={() => setReloadToken((prev) => prev + 1)}
              disabled={isLoading}
              className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 shadow-xs transition-colors hover:bg-zinc-50 hover:text-zinc-900 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Total Reviews</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">{effectiveTotalItems.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Average Platform Rating</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1 flex items-center gap-1.5">
            {avgRating} <Star className="w-5 h-5 fill-zinc-900 text-zinc-900" />
          </h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Page Reviews</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">{visibleReviews.length.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Target Entity Filter</p>
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-full bg-white border border-zinc-200 rounded-lg py-1.5 px-2.5 text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
          >
            <option value="all">All Entity Types</option>
            <option value="product">Products</option>
            <option value="service">Services</option>
            <option value="shop">Shops</option>
          </select>
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-3 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-sm text-zinc-900">
          <AlertCircle className="h-4 w-4 text-zinc-900 flex-shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {isLoading ? (
        <CardGridSkeleton count={4} />
      ) : visibleReviews.length > 0 ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleReviews.map((r, i) => {
              const review_id = r.review_id || String(i);
              const review_rating = Number(r.review_rating || 5);
              const target_type = r.review_target_type || (r.product_id ? 'product' : r.service_id ? 'service' : r.shop_id ? 'shop' : 'product');
              const review_description = r.review_description || (r.review_title ? `[${r.review_title}]` : 'No written comment.');
              const buyer_id = r.buyer_id || 'Buyer';
              const target_id = r.review_target_id || r.product_id || r.service_id || r.shop_id || 'N/A';

              return (
                <div key={review_id} className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-4 h-4 ${idx < review_rating ? 'fill-zinc-900 text-zinc-900' : 'text-zinc-200'}`}
                        />
                      ))}
                      <span className="ml-2 text-xs font-semibold text-zinc-700">{review_rating}/5</span>
                    </div>
                    <span className="px-2 py-0.5 rounded border border-zinc-200 bg-zinc-100 text-[10px] uppercase tracking-wider font-semibold text-zinc-800">
                      {target_type}
                    </span>
                  </div>
                  <p className="text-zinc-800 text-sm leading-relaxed">&ldquo;{review_description}&rdquo;</p>
                  <div className="flex items-center justify-between text-xs text-zinc-500 pt-3 border-t border-zinc-100">
                    <span>By: {buyer_id}</span>
                    <span>Target: {target_id}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
            <PaginationBar
              page={page}
              totalPages={effectiveTotalPages}
              totalItems={effectiveTotalItems}
              pageSize={PAGE_SIZE}
              currentCount={visibleReviews.length}
              itemLabel="reviews"
              isLoading={isLoading}
              onPageChange={setPage}
            />
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Star}
          title="No reviews found"
          description={searchTerm || typeFilter !== 'all' ? "No reviews match your selected search query or entity filter." : "There are currently no reviews submitted on the platform."}
        />
      )}
    </div>
  );
}
