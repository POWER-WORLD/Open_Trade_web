"use client";

import { useEffect, useMemo, useState } from 'react';
import { 
  Star, Search, RefreshCw, Filter, AlertCircle, 
  MessageSquare, ThumbsUp, ShieldAlert, CheckCircle2 
} from 'lucide-react';

interface ReviewRecord {
  review_id: string;
  targetId: string;
  targetType: string;
  reviewerId: string;
  rating: number;
  comment: string;
  status: string;
  createdAt: string;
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
      result = result.filter((r) => r.targetType?.toLowerCase() === typeFilter.toLowerCase());
    }
    const query = searchTerm.trim().toLowerCase();
    if (query) {
      result = result.filter(
        (r) =>
          r.comment?.toLowerCase().includes(query) ||
          r.reviewerId?.toLowerCase().includes(query) ||
          r.targetId?.toLowerCase().includes(query)
      );
    }
    return result;
  }, [reviews, typeFilter, searchTerm]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Star className="w-7 h-7 text-amber-400 fill-amber-400" />
            Reviews & Ratings Moderation
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Audit product, service, and shop reviews submitted by marketplace buyers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search comments, reviewer, target..."
              className="w-72 rounded-xl border border-slate-700/50 bg-[#1e293b]/80 backdrop-blur-md py-2 pl-9 pr-4 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setReloadToken((prev) => prev + 1)}
            className="flex items-center gap-2 rounded-xl border border-slate-700/50 bg-[#1e293b]/80 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#1e293b]/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-700/50 shadow-lg">
          <p className="text-xs font-semibold text-slate-400">Total Reviews</p>
          <h3 className="text-2xl font-bold text-white mt-1">{reviews.length.toLocaleString()}</h3>
        </div>
        <div className="bg-[#1e293b]/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-700/50 shadow-lg">
          <p className="text-xs font-semibold text-slate-400">Average Platform Rating</p>
          <h3 className="text-2xl font-bold text-amber-400 mt-1 flex items-center gap-1">
            {avgRating} <Star className="w-5 h-5 fill-amber-400" />
          </h3>
        </div>
        <div className="bg-[#1e293b]/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-700/50 shadow-lg">
          <p className="text-xs font-semibold text-slate-400">Filtered Reviews</p>
          <h3 className="text-2xl font-bold text-indigo-400 mt-1">{filteredReviews.length.toLocaleString()}</h3>
        </div>
        <div className="bg-[#1e293b]/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-700/50 shadow-lg">
          <p className="text-xs font-semibold text-slate-400">Target Entity Filter</p>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="mt-1 w-full bg-slate-800 border border-slate-700 rounded-lg py-1 px-2 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-500"
          >
            <option value="all">All Entity Types</option>
            <option value="product">Products</option>
            <option value="service">Services</option>
            <option value="shop">Shops</option>
          </select>
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4 text-rose-400" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {isLoading ? (
          <div className="col-span-2 py-12 text-center text-slate-400">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
            Loading reviews...
          </div>
        ) : filteredReviews.length > 0 ? (
          filteredReviews.map((r, i) => (
            <div key={r.review_id || i} className="bg-[#1e293b]/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-700/50 shadow-lg space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={`w-4 h-4 ${idx < (r.rating || 5) ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}`}
                    />
                  ))}
                  <span className="ml-2 text-xs font-semibold text-slate-300">{r.rating}/5</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium border border-indigo-500/20 bg-indigo-500/10 text-indigo-300">
                  {r.targetType || 'product'}
                </span>
              </div>
              <p className="text-slate-200 text-sm italic">"{r.comment || 'No written comment.'}"</p>
              <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-700/40">
                <span>By: {r.reviewerId || 'Buyer'}</span>
                <span>Target: {r.targetId || 'N/A'}</span>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-2 py-12 text-center text-slate-400 bg-[#1e293b]/80 rounded-2xl border border-slate-800">
            No reviews found matching criteria.
          </div>
        )}
      </div>
    </div>
  );
}
