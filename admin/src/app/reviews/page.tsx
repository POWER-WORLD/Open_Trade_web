"use client";

import { useEffect, useMemo, useState } from 'react';
import { Star, Search, RefreshCw, AlertCircle } from 'lucide-react';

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

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const loadReviews = async () => {
      setIsLoading(true);
      setError('');
      try {
        const response = await fetch('/api/admin/reviews', { cache: 'no-store' });
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(payload?.error || 'Unable to load reviews.');
        }
        setReviews(Array.isArray(payload?.reviews) ? payload.reviews : Array.isArray(payload) ? payload : []);
      } catch (err) {
        setReviews([]);
        setError(err instanceof Error ? err.message : 'Unable to load reviews.');
      } finally {
        setIsLoading(false);
      }
    };

    void loadReviews();
  }, [reloadToken]);

  const filteredReviews = useMemo(() => {
    let result = reviews;
    if (typeFilter !== 'all') {
      result = result.filter((r) => {
        const targetType = r.review_target_type || '';
        return targetType.toLowerCase() === typeFilter.toLowerCase();
      });
    }
    const query = searchTerm.trim().toLowerCase();
    if (query) {
      result = result.filter(
        (r) => {
          const desc = (r.review_description || '').toLowerCase();
          const title = (r.review_title || '').toLowerCase();
          const reviewer = (r.buyer_id || '').toLowerCase();
          const target = (r.review_target_id || r.product_id || r.service_id || r.shop_id || '').toLowerCase();
          return desc.includes(query) || title.includes(query) || reviewer.includes(query) || target.includes(query);
        }
      );
    }
    return result;
  }, [reviews, typeFilter, searchTerm]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + (Number(r.review_rating) || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2">
            <Star className="w-6 h-6 text-zinc-900 fill-zinc-900" />
            Reviews & Ratings Moderation
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-zinc-500">
            Audit product, service, and shop reviews submitted by marketplace buyers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search comments, reviewer, target..."
              className="w-full sm:w-64 rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-4 text-xs sm:text-sm text-zinc-900 shadow-sm transition-all focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 placeholder:text-zinc-400"
            />
          </div>
          <button
            type="button"
            onClick={() => setReloadToken((prev) => prev + 1)}
            className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Total Reviews</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">{reviews.length.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Average Platform Rating</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1 flex items-center gap-1.5">
            {avgRating} <Star className="w-5 h-5 fill-zinc-900 text-zinc-900" />
          </h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Filtered Reviews</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">{filteredReviews.length.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Target Entity Filter</p>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {isLoading ? (
          <div className="col-span-2 py-12 text-center text-zinc-500">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-zinc-700" />
            Loading reviews...
          </div>
        ) : filteredReviews.length > 0 ? (
          filteredReviews.map((r, i) => {
            const review_id = r.review_id || String(i);
            const review_rating = Number(r.review_rating || 5);
            const target_type = r.review_target_type || (r.product_id ? 'product' : r.service_id ? 'service' : r.shop_id ? 'shop' : 'product');
            const review_description = r.review_description || (r.review_title ? `[${r.review_title}]` : 'No written comment.');
            const buyer_id = r.buyer_id || 'Buyer';
            const target_id = r.review_target_id || r.product_id || r.service_id || r.shop_id || 'N/A';

            return (
              <div key={review_id} className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm space-y-3">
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
                <p className="text-zinc-800 text-sm leading-relaxed">"{review_description}"</p>
                <div className="flex items-center justify-between text-xs text-zinc-500 pt-3 border-t border-zinc-100">
                  <span>By: {buyer_id}</span>
                  <span>Target: {target_id}</span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-2 py-12 text-center text-zinc-500 bg-white rounded-xl border border-zinc-200">
            No reviews found matching criteria.
          </div>
        )}
      </div>
    </div>
  );
}
