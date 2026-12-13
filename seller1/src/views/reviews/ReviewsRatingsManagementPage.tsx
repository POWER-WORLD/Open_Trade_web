'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Helmet } from 'react-helmet-async';
import {
  Search,
  Plus,
  PencilLine,
  Trash2,
  Save,
  MessageSquare,
  CheckCircle,
  Clock3,
  Star
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import RatingStars from '@/components/common/RatingStars';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import StatusBadge from '@/components/common/StatusBadge';
import ConfirmationModal from '@/components/common/ConfirmationModal';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import { getProducts } from '@/services/productService';
import { getServices } from '@/services/serviceService';
import {
  changeReviewRatingStatus,
  createReviewRating,
  deleteReviewRating,
  getReviewsRatings,
  getReviewsRatingsStats,
  updateReviewRating,
  upsertReviewRatingResponse
} from '@/services/reviewsRatingsService';

const STATUS_BADGE_CLASSES: Record<string, string> = {
  published: 'bg-green-100 text-green-700',
  hidden: 'bg-gray-100 text-gray-700',
  flagged: 'bg-amber-100 text-amber-700'
};

const TARGET_COPY = {
  shop: {
    singular: 'Shop',
    listDescription: 'Monitor your shop-level trust, feedback quality, and team responses.'
  },
  product: {
    singular: 'Product',
    listDescription: 'Manage product-specific sentiment, ratings, and issue-driven responses.'
  },
  service: {
    singular: 'Service',
    listDescription: 'Track service experience ratings and improve response quality quickly.'
  },
  provider: {
    singular: 'Provider',
    listDescription: 'Manage provider reputation, service quality feedback, and client responses.'
  }
} as const;

interface ReviewFormState {
  target_type: string;
  target_id: string;
  target_name: string;
  buyer_id: string;
  buyer_name: string;
  rating: number;
  title: string;
  comment: string;
  status: string;
  verified_purchase: boolean;
  helpful_count: number;
  response_text: string;
}

const createDefaultFormState = ({ target_type, shop_id }: { target_type: string; shop_id: string }): ReviewFormState => ({
  target_type,
  target_id: target_type === 'shop' || target_type === 'provider' ? String(shop_id || '').trim() : '',
  target_name: '',
  buyer_id: '',
  buyer_name: '',
  rating: 5,
  title: '',
  comment: '',
  status: 'published',
  verified_purchase: false,
  helpful_count: 0,
  response_text: ''
});

const toSafeNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const RatingBreakdownRow = ({ label, value, total }: { label: string; value: number; total: number }) => {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="grid grid-cols-[68px_1fr_56px] items-center gap-2">
      <p className="text-xs text-gray-600">{label}</p>
      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
        <div className="h-full rounded-full bg-blue-500" style={{ width: `${percentage}%` }} />
      </div>
      <p className="text-xs text-right text-gray-600">{value}</p>
    </div>
  );
};

interface ReviewsRatingsManagementPageProps {
  targetType: 'shop' | 'product' | 'service' | 'provider';
  pageTitle: string;
}

interface ReviewResponse {
  text?: string;
  responded_by?: string;
  responded_at?: string;
}

interface Review {
  _id?: string;
  review_id: string;
  shop_id?: string;
  seller_id?: string;
  target_type: string;
  target_id: string;
  target_name?: string;
  buyer_id?: string;
  buyer_name?: string;
  rating: number;
  title: string;
  comment: string;
  status: string;
  verified_purchase?: boolean;
  helpful_count?: number;
  response?: ReviewResponse;
  created_at?: string;
  updated_at?: string;
  updatedAt?: string;
}

interface TargetOption {
  value: string;
  label: string;
}

const ReviewsRatingsManagementPage: React.FC<ReviewsRatingsManagementPageProps> = ({ targetType, pageTitle }) => {
  const { token, currentUser } = useAuth();

  const shop_id = String(currentUser?.shop_id || '');
  const target_copy = TARGET_COPY[targetType] || TARGET_COPY.shop;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats_loading, setStatsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [target_options_loading, setTargetOptionsLoading] = useState(false);
  const [pending_delete_review, setPendingDeleteReview] = useState<Review | null>(null);
  const [deleting_review, setDeletingReview] = useState(false);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState({
    totalReviews: 0,
    averageRating: 0,
    respondedCount: 0,
    pendingResponses: 0,
    responseRatePercent: 0,
    ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<number, number>
  });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [target_options, setTargetOptions] = useState<TargetOption[]>([]);

  const [search_text, setSearchText] = useState('');
  const [status_filter, setStatusFilter] = useState('');
  const [rating_filter, setRatingFilter] = useState('');
  const [has_response_filter, setHasResponseFilter] = useState('');
  const [target_id_filter, setTargetIdFilter] = useState('');

  const [editing_review_id, setEditingReviewId] = useState('');
  const [is_create_mode, setIsCreateMode] = useState(false);
  const [form_state, setFormState] = useState(() => createDefaultFormState({ target_type: targetType, shop_id }));

  const section_badge_label = useMemo(() => {
    if (targetType === 'product') return 'Product Reputation';
    if (targetType === 'service') return 'Service Reputation';
    if (targetType === 'provider') return 'Provider Reputation';
    return 'Shop Reputation';
  }, [targetType]);

  const active_review = useMemo(
    () => reviews.find((item) => (item.review_id || item._id) === editing_review_id) || null,
    [reviews, editing_review_id]
  );

  const setFormField = (key: keyof ReviewFormState, value: unknown) => {
    setFormState((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  const buildFilters = () => ({
    target_type: targetType,
    search: search_text,
    status: status_filter,
    rating: rating_filter,
    has_response: has_response_filter,
    target_id: target_id_filter,
    page: 1,
    limit: 20
  });

  const loadTargetOptions = async () => {
    if (!token) return;

    setTargetOptionsLoading(true);
    try {
      if (targetType === 'shop') {
        const resolved_shop_id = String(shop_id || '').trim();
        setTargetOptions(
          resolved_shop_id
            ? [{ value: resolved_shop_id, label: (currentUser as any)?.shop_name || (currentUser as any)?.business_info?.business_name || 'Current Shop' }]
            : []
        );
        return;
      }

      if (targetType === 'provider') {
        const resolved_provider_id = String(shop_id || '').trim();
        setTargetOptions(
          resolved_provider_id
            ? [{ value: resolved_provider_id, label: (currentUser as any)?.shop_name || (currentUser as any)?.business_info?.business_name || 'Current Provider' }]
            : []
        );
        return;
      }

      if (targetType === 'product') {
        const response = await getProducts({ token });
        const options = Array.isArray(response?.products)
          ? response.products
            .map((item) => ({
              value: String(item?.product_id || item?._id || '').trim(),
              label: String(item?.product_name || item?.name || item?.title || '').trim()
            }))
            .filter((item) => item.value && item.label)
          : [];

        setTargetOptions(options);
        return;
      }

      if (targetType === 'service') {
        const response = await getServices({ token });
        const options = Array.isArray(response?.services)
          ? response.services
            .map((item) => ({
              value: String(item?.service_id || item?._id || '').trim(),
              label: String(item?.service_name || item?.name || item?.title || '').trim()
            }))
            .filter((item) => item.value && item.label)
          : [];

        setTargetOptions(options);
      }
    } catch (error) {
      toast.error((error as Error)?.message || `Failed to load ${target_copy.singular.toLowerCase()} options`);
      setTargetOptions([]);
    } finally {
      setTargetOptionsLoading(false);
    }
  };

  const loadReviews = async (overrideFilters?: Record<string, unknown>) => {
    if (!token) return;

    setLoading(true);
    setError(null);
    try {
      const response = await getReviewsRatings({
        token,
        searchParams: overrideFilters || buildFilters()
      });

      setReviews(Array.isArray(response?.reviews) ? response.reviews : []);
      setPagination(
        response?.pagination || {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 1
        }
      );
    } catch (err) {
      const message = (err as Error)?.message || 'Failed to load reviews and ratings';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    if (!token) return;

    setStatsLoading(true);
    try {
      const response = await getReviewsRatingsStats({
        token,
        searchParams: {
          target_type: targetType,
          target_id: target_id_filter
        }
      });

      setStats(
        response?.stats || {
          totalReviews: 0,
          averageRating: 0,
          respondedCount: 0,
          pendingResponses: 0,
          responseRatePercent: 0,
          ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        }
      );
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to load rating breakdown');
    } finally {
      setStatsLoading(false);
    }
  };

  const refreshAll = async (overrideFilters?: Record<string, unknown>) => {
    await Promise.all([loadReviews(overrideFilters), loadStats()]);
  };

  useEffect(() => {
    if (!token) return;

    const next_default = createDefaultFormState({ target_type: targetType, shop_id });
    setFormState(next_default);
    setEditingReviewId('');
    setIsCreateMode(false);
    setTargetIdFilter('');

    loadTargetOptions();
    refreshAll({
      target_type: targetType,
      page: 1,
      limit: 20
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, targetType, shop_id]);

  const onApplyFilters = async (event: React.FormEvent) => {
    event.preventDefault();
    await refreshAll(buildFilters());
  };

  const onStartCreate = () => {
    const next_default = createDefaultFormState({ target_type: targetType, shop_id });
    if (target_id_filter) {
      next_default.target_id = target_id_filter;
    } else if (targetType !== 'shop' && target_options.length === 1) {
      next_default.target_id = target_options[0].value;
      next_default.target_name = target_options[0].label;
    }

    setFormState(next_default);
    setEditingReviewId('');
    setIsCreateMode(true);
  };

  const onStartEdit = (review: Review) => {
    const review_id = review.review_id || review._id;
    if (!review_id) return;

    setEditingReviewId(review_id);
    setIsCreateMode(false);
    setFormState({
      target_type: review.target_type || targetType,
      target_id: String(review.target_id || '').trim(),
      target_name: review.target_name || '',
      buyer_id: review.buyer_id || '',
      buyer_name: review.buyer_name || '',
      rating: toSafeNumber(review.rating, 5),
      title: review.title || '',
      comment: review.comment || '',
      status: review.status || 'published',
      verified_purchase: Boolean(review.verified_purchase),
      helpful_count: toSafeNumber(review.helpful_count, 0),
      response_text: review?.response?.text || ''
    });
  };

  const onCancelEdit = () => {
    setEditingReviewId('');
    setIsCreateMode(false);
    setFormState(createDefaultFormState({ target_type: targetType, shop_id }));
  };

  const onSaveReview = async () => {
    if (!token) return;

    const normalized_target_id = String(form_state.target_id || '').trim();
    if (!normalized_target_id) {
      toast.error(`${target_copy.singular} ID is required`);
      return;
    }

    const normalized_rating = toSafeNumber(form_state.rating, 0);
    if (normalized_rating < 1 || normalized_rating > 5) {
      toast.error('Rating must be between 1 and 5');
      return;
    }

    const payload = {
      target_type: targetType,
      target_id: normalized_target_id,
      target_name: String(form_state.target_name || '').trim(),
      buyer_id: String(form_state.buyer_id || '').trim(),
      buyer_name: String(form_state.buyer_name || '').trim() || 'Anonymous',
      rating: normalized_rating,
      title: String(form_state.title || '').trim(),
      comment: String(form_state.comment || '').trim(),
      status: form_state.status,
      verified_purchase: Boolean(form_state.verified_purchase),
      helpful_count: Math.max(0, Math.trunc(toSafeNumber(form_state.helpful_count, 0))),
      response_text: String(form_state.response_text || '').trim()
    };

    setSaving(true);
    try {
      if (is_create_mode) {
        await createReviewRating({ token, payload });
        toast.success('Review created successfully');
      } else {
        const review_id = editing_review_id;
        if (!review_id) {
          toast.error('Review ID is missing for update');
          return;
        }

        await updateReviewRating({
          token,
          review_id,
          payload
        });
        toast.success('Review updated successfully');
      }

      await refreshAll(buildFilters());
      onCancelEdit();
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to save review');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteReview = async () => {
    const review_id = pending_delete_review?.review_id || pending_delete_review?._id;
    if (!token || !review_id) return;

    setDeletingReview(true);
    try {
      await deleteReviewRating({ token, review_id });
      toast.success('Review deleted successfully');
      setPendingDeleteReview(null);
      await refreshAll(buildFilters());
      if (editing_review_id === review_id) {
        onCancelEdit();
      }
    } catch (err) {
      toast.error((err as Error)?.message || 'Failed to delete review');
    } finally {
      setDeletingReview(false);
    }
  };

  const onToggleStatus = async (review: Review) => {
    if (!token) return;

    const review_id = review.review_id || review._id;
    if (!review_id) return;

    const next_status = review.status === 'published' ? 'hidden' : 'published';

    try {
      await changeReviewRatingStatus({ token, review_id, status: next_status });
      toast.success(`Review marked as ${next_status}`);
      await refreshAll(buildFilters());
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to update review status');
    }
  };

  const onClearResponse = async () => {
    if (!token || is_create_mode) return;
    if (!editing_review_id) return;

    try {
      await upsertReviewRatingResponse({
        token,
        review_id: editing_review_id,
        clear_response: true
      });
      toast.success('Response removed');
      setFormField('response_text', '');
      await refreshAll(buildFilters());
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to remove response');
    }
  };

  return (
    <>
      <Helmet>
        <title>{pageTitle} - Seller Center</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <PageHeader
          title={pageTitle}
          subtitle={target_copy.listDescription}
          variant="gradient"
          onRefresh={() => refreshAll(buildFilters())}
          isRefreshing={loading || stats_loading}
          actions={
            <Button
              type="button"
              size="sm"
              onClick={onStartCreate}
              className="gap-2 rounded-xl"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Review
            </Button>
          }
        />

        <Card>
          <CardContent className="p-4 md:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-blue-700">{section_badge_label}</p>
                <p className="text-sm text-gray-500 mt-1">Filter and review records without leaving this page.</p>
              </div>
            </div>

            <form onSubmit={onApplyFilters} className="grid grid-cols-1 lg:grid-cols-[1.2fr_repeat(4,180px)_auto] gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search_text}
                  onChange={(event) => setSearchText(event.target.value)}
                  placeholder="Search by review id, reviewer, title, comment"
                  className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <select
                value={status_filter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="w-full rounded-lg border border-gray-300 py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Status</option>
                <option value="published">Published</option>
                <option value="hidden">Hidden</option>
                <option value="flagged">Flagged</option>
              </select>

              <select
                value={rating_filter}
                onChange={(event) => setRatingFilter(event.target.value)}
                className="w-full rounded-lg border border-gray-300 py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Ratings</option>
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="2">2 Stars</option>
                <option value="1">1 Star</option>
              </select>

              <select
                value={has_response_filter}
                onChange={(event) => setHasResponseFilter(event.target.value)}
                className="w-full rounded-lg border border-gray-300 py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Responses</option>
                <option value="true">Responded</option>
                <option value="false">Pending</option>
              </select>

              <select
                value={target_id_filter}
                onChange={(event) => setTargetIdFilter(event.target.value)}
                className="w-full rounded-lg border border-gray-300 py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={target_options_loading}
              >
                <option value="">All {target_copy.singular}s</option>
                {target_options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <Button type="submit">Apply</Button>
            </form>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <MetricCard
            icon={Star}
            label="Average Rating"
            value={stats_loading ? '...' : stats.averageRating.toFixed(2)}
            helper={`${stats.totalReviews || 0} total reviews`}
            colorClass="bg-blue-50 border-blue-100 text-blue-700"
            variant="bordered"
          />
          <MetricCard
            icon={CheckCircle}
            label="Responded"
            value={stats_loading ? '...' : stats.respondedCount || 0}
            helper={`${stats.responseRatePercent || 0}% response rate`}
            colorClass="bg-green-50 border-green-100 text-green-700"
            variant="bordered"
          />
          <MetricCard
            icon={Clock3}
            label="Pending Responses"
            value={stats_loading ? '...' : stats.pendingResponses || 0}
            helper="Awaiting action"
            colorClass="bg-amber-50 border-amber-100 text-amber-700"
            variant="bordered"
          />
          <Card className="shadow-none border-gray-200">
            <CardContent className="p-4 space-y-2">
              <p className="text-xs text-gray-500 font-medium">Rating Breakdown</p>
              {[5, 4, 3, 2, 1].map((score) => (
                <RatingBreakdownRow
                  key={score}
                  label={`${score} Star`}
                  value={stats.ratingBreakdown?.[score] || 0}
                  total={stats.totalReviews || 0}
                />
              ))}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="p-0">
            {error ? (
              <div className="p-4">
                <ErrorState message={error} onRetry={() => loadReviews(buildFilters())} retrying={loading} compact />
              </div>
            ) : loading ? (
              <div className="py-16 flex items-center justify-center">
                <LoadingSpinner size="lg" />
              </div>
            ) : reviews.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={Star}
                  title="No reviews found"
                  description="No reviews match your current search or filter criteria."
                  compact
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left p-3 font-semibold text-gray-700">Review</th>
                      <th className="text-left p-3 font-semibold text-gray-700">Target</th>
                      <th className="text-left p-3 font-semibold text-gray-700">Rating</th>
                      <th className="text-left p-3 font-semibold text-gray-700">Status</th>
                      <th className="text-left p-3 font-semibold text-gray-700">Response</th>
                      <th className="text-left p-3 font-semibold text-gray-700">Updated</th>
                      <th className="text-right p-3 font-semibold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviews.map((review) => {
                      const review_id = review.review_id || review._id || '';
                      const response_text = review?.response?.text || '';
                      const status_class = STATUS_BADGE_CLASSES[review.status] || STATUS_BADGE_CLASSES.published;

                      return (
                        <tr key={review_id} className="border-b last:border-0 align-top">
                          <td className="p-3 min-w-[260px]">
                            <p className="text-xs text-gray-500 font-mono">{review_id}</p>
                            <p className="font-medium text-gray-900 mt-1">{review.title || 'Untitled review'}</p>
                            <p className="text-xs text-gray-500 mt-1">By {review.buyer_name || 'Anonymous'}</p>
                            {review.comment ? (
                              <p className="text-xs text-gray-600 mt-2 line-clamp-2">{review.comment}</p>
                            ) : null}
                          </td>
                          <td className="p-3 min-w-[220px]">
                            <p className="font-medium text-gray-900">{review.target_name || '-'}</p>
                            <p className="text-xs text-gray-500 mt-1 font-mono">{review.target_id || '-'}</p>
                          </td>
                          <td className="p-3 min-w-[160px]">
                            <RatingStars rating={toSafeNumber(review.rating, 0)} />
                          </td>
                          <td className="p-3">
                            <StatusBadge status={review.status || 'published'} />
                          </td>
                          <td className="p-3 min-w-[220px]">
                            {response_text ? (
                              <div>
                                <p className="text-xs font-medium text-green-700">Responded</p>
                                <p className="text-xs text-gray-600 line-clamp-2 mt-1">{response_text}</p>
                              </div>
                            ) : (
                              <p className="text-xs text-amber-700 font-medium">Pending response</p>
                            )}
                          </td>
                          <td className="p-3 whitespace-nowrap text-xs text-gray-600">
                            {review.updated_at || review.updatedAt ? new Date(review.updated_at || review.updatedAt || '').toLocaleDateString() : '-'}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center justify-end gap-2">
                              <Button type="button" variant="outline" size="sm" onClick={() => onStartEdit(review)}>
                                <PencilLine className="w-4 h-4 mr-1" />
                                Edit
                              </Button>
                              <Button type="button" variant="outline" size="sm" onClick={() => onToggleStatus(review)}>
                                {review.status === 'published' ? 'Hide' : 'Publish'}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                aria-label={`Delete review ${review.title || review_id}`}
                                className="text-red-600 border-red-200 hover:bg-red-50"
                                onClick={() => setPendingDeleteReview(review)}
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {(is_create_mode || active_review) && (
          <Card>
            <CardContent className="p-4 md:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {is_create_mode ? `Add ${target_copy.singular} Review` : 'Edit Review'}
                  </h2>
                  {!is_create_mode && active_review ? (
                    <p className="text-xs text-gray-500 font-mono mt-0.5">{active_review.review_id || active_review._id}</p>
                  ) : null}
                </div>
                <Button type="button" variant="outline" onClick={onCancelEdit}>Cancel</Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="text-sm text-gray-700">
                  {target_copy.singular} ID
                  {targetType === 'shop' ? (
                    <input
                      type="text"
                      value={form_state.target_id}
                      readOnly
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50"
                    />
                  ) : (
                    <select
                      value={form_state.target_id}
                      onChange={(event) => {
                        const next_target_id = event.target.value;
                        const matched_option = target_options.find((item) => item.value === next_target_id);
                        setFormState((prev) => ({
                          ...prev,
                          target_id: next_target_id,
                          target_name: matched_option?.label || prev.target_name
                        }));
                      }}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                    >
                      <option value="">Select {target_copy.singular}</option>
                      {target_options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  )}
                </label>

                <label className="text-sm text-gray-700">
                  {target_copy.singular} Name
                  <input
                    type="text"
                    value={form_state.target_name}
                    onChange={(event) => setFormField('target_name', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>

                <label className="text-sm text-gray-700">
                  Reviewer Name
                  <input
                    type="text"
                    value={form_state.buyer_name}
                    onChange={(event) => setFormField('buyer_name', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <label className="text-sm text-gray-700">
                  Reviewer ID
                  <input
                    type="text"
                    value={form_state.buyer_id}
                    onChange={(event) => setFormField('buyer_id', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>

                <label className="text-sm text-gray-700">
                  Rating (1-5)
                  <input
                    type="number"
                    min="1"
                    max="5"
                    step="0.1"
                    value={form_state.rating}
                    onChange={(event) => setFormField('rating', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>

                <label className="text-sm text-gray-700">
                  Helpful Count
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form_state.helpful_count}
                    onChange={(event) => setFormField('helpful_count', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>

                <label className="text-sm text-gray-700">
                  Status
                  <select
                    value={form_state.status}
                    onChange={(event) => setFormField('status', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  >
                    <option value="published">Published</option>
                    <option value="hidden">Hidden</option>
                    <option value="flagged">Flagged</option>
                  </select>
                </label>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={Boolean(form_state.verified_purchase)}
                  onChange={(event) => setFormField('verified_purchase', event.target.checked)}
                />
                Verified purchase
              </label>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="text-sm text-gray-700">
                  Review Title
                  <input
                    type="text"
                    value={form_state.title}
                    onChange={(event) => setFormField('title', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>

                <label className="text-sm text-gray-700">
                  Review Comment
                  <textarea
                    rows={3}
                    value={form_state.comment}
                    onChange={(event) => setFormField('comment', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
              </div>

              <label className="text-sm text-gray-700 block">
                Seller Response
                <textarea
                  rows={4}
                  value={form_state.response_text}
                  onChange={(event) => setFormField('response_text', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  placeholder="Write an official response to this review"
                />
              </label>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-gray-500 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4" />
                  Save will update both review content and response.
                </div>
                <div className="flex items-center gap-2">
                  {!is_create_mode && active_review?.response?.text ? (
                    <Button type="button" variant="outline" onClick={onClearResponse}>
                      Clear Response
                    </Button>
                  ) : null}
                  <Button type="button" onClick={onSaveReview} disabled={saving}>
                    {saving ? <LoadingSpinner size="sm" className="mr-2 text-white" /> : <Save className="w-4 h-4 mr-2" />}
                    Save Review
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <p className="text-xs text-muted-foreground">
          Showing {reviews.length} of {pagination.total || 0} reviews.
        </p>
      </div>

      <ConfirmationModal
        isOpen={Boolean(pending_delete_review)}
        onClose={() => !deleting_review && setPendingDeleteReview(null)}
        onConfirm={handleConfirmDeleteReview}
        title="Delete Review"
        message={`Are you sure you want to delete "${pending_delete_review?.title || 'this review'}"? This action cannot be undone.`}
        confirmText="Delete Review"
        variant="destructive"
        submitting={deleting_review}
      />
    </>
  );
};

export default ReviewsRatingsManagementPage;
