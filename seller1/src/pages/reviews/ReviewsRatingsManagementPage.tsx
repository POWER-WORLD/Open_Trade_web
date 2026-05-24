import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Helmet } from 'react-helmet';
import {
  Search,
  RefreshCw,
  Plus,
  PencilLine,
  Trash2,
  Save,
  MessageSquare,
  CheckCircle,
  Clock3,
  Star,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import RatingStars from '@/components/common/RatingStars';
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

const STATUS_BADGE_CLASSES = {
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
  targetType: string;
  targetId: string;
  targetName: string;
  reviewerId: string;
  reviewerName: string;
  rating: number;
  title: string;
  comment: string;
  status: string;
  verifiedPurchase: boolean;
  helpfulCount: number;
  responseText: string;
}

const createDefaultFormState = ({ targetType, shopId }: { targetType: string, shopId: string }): ReviewFormState => ({
  targetType,
  targetId: targetType === 'shop' || targetType === 'provider' ? String(shopId || '').trim() : '',
  targetName: '',
  reviewerId: '',
  reviewerName: '',
  rating: 5,
  title: '',
  comment: '',
  status: 'published',
  verifiedPurchase: false,
  helpfulCount: 0,
  responseText: ''
});

const toSafeNumber = (value: any, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const RatingBreakdownRow = ({ label, value, total }: { label: string, value: number, total: number }) => {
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

const StatCard = ({ icon: Icon, label, value, helper, accentClass }: { icon: any, label: string, value: string | number, helper?: string, accentClass: string }) => (
  <Card className="shadow-none border-gray-200">
    <CardContent className="p-4">
      <div className="flex items-start gap-3">
        <div className={`rounded-lg p-2 ${accentClass}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs text-gray-500 font-medium">{label}</p>
          <p className="text-2xl font-bold text-gray-900 leading-tight mt-1">{value}</p>
          {helper ? <p className="text-xs text-gray-500 mt-1">{helper}</p> : null}
        </div>
      </div>
    </CardContent>
  </Card>
);

interface ReviewsRatingsManagementPageProps {
  targetType: 'shop' | 'product' | 'service' | 'provider';
  pageTitle: string;
}

interface ReviewResponse {
  text?: string;
}

interface Review {
  _id?: string;
  review_id?: string;
  targetType?: string;
  targetId?: string;
  targetName?: string;
  reviewerId?: string;
  reviewerName?: string;
  rating?: number;
  title?: string;
  comment?: string;
  status?: string;
  verifiedPurchase?: boolean;
  helpfulCount?: number;
  response?: ReviewResponse;
  updatedAt?: string;
}

interface TargetOption {
  value: string;
  label: string;
}

const ReviewsRatingsManagementPage: React.FC<ReviewsRatingsManagementPageProps> = ({ targetType, pageTitle }) => {
  const { token, currentUser } = useAuth();

  const shopId = String(currentUser?.shop_id || currentUser?.shopId || '');
  const targetCopy = TARGET_COPY[targetType] || TARGET_COPY.shop;

  const [loading, setLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [targetOptionsLoading, setTargetOptionsLoading] = useState(false);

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
  const [targetOptions, setTargetOptions] = useState<TargetOption[]>([]);

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [hasResponseFilter, setHasResponseFilter] = useState('');
  const [targetIdFilter, setTargetIdFilter] = useState('');

  const [editingReviewId, setEditingReviewId] = useState('');
  const [isCreateMode, setIsCreateMode] = useState(false);
  const [formState, setFormState] = useState(() => createDefaultFormState({ targetType, shopId }));

  const sectionBadgeLabel = useMemo(() => {
    if (targetType === 'product') return 'Product Reputation';
    if (targetType === 'service') return 'Service Reputation';
    if (targetType === 'provider') return 'Provider Reputation';
    return 'Shop Reputation';
  }, [targetType]);

  const activeReview = useMemo(
    () => reviews.find((item) => (item.review_id || item._id) === editingReviewId) || null,
    [reviews, editingReviewId]
  );

  const setFormField = (key: keyof ReviewFormState, value: any) => {
    setFormState((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  const buildFilters = () => ({
    targetType,
    search: searchText,
    status: statusFilter,
    rating: ratingFilter,
    hasResponse: hasResponseFilter,
    targetId: targetIdFilter,
    page: 1,
    limit: 20
  });

  const loadTargetOptions = async () => {
    if (!token) return;

    setTargetOptionsLoading(true);
    try {
      if (targetType === 'shop') {
        const resolvedShopId = String(shopId || '').trim();
        setTargetOptions(
          resolvedShopId
            ? [{ value: resolvedShopId, label: (currentUser as any)?.spaceName || (currentUser as any)?.business_info?.business_name || 'Current Shop' }]
            : []
        );
        return;
      }

      if (targetType === 'provider') {
        const resolvedProviderId = String(shopId || '').trim();
        setTargetOptions(
          resolvedProviderId
            ? [{ value: resolvedProviderId, label: (currentUser as any)?.spaceName || (currentUser as any)?.business_info?.business_name || 'Current Provider' }]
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
              label: String(item?.productName || item?.title || item?.name || '').trim()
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
              label: String(item?.serviceName || item?.title || item?.name || '').trim()
            }))
            .filter((item) => item.value && item.label)
          : [];

        setTargetOptions(options);
      }
    } catch (error) {
      toast.error((error as Error)?.message || `Failed to load ${targetCopy.singular.toLowerCase()} options`);
      setTargetOptions([]);
    } finally {
      setTargetOptionsLoading(false);
    }
  };

  const loadReviews = async (overrideFilters?: Record<string, any>) => {
    if (!token) return;

    setLoading(true);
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
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to load reviews and ratings');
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
          targetType,
          targetId: targetIdFilter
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

  const refreshAll = async (overrideFilters?: Record<string, any>) => {
    await Promise.all([loadReviews(overrideFilters), loadStats()]);
  };

  useEffect(() => {
    if (!token) return;

    const nextDefault = createDefaultFormState({ targetType, shopId });
    setFormState(nextDefault);
    setEditingReviewId('');
    setIsCreateMode(false);
    setTargetIdFilter('');

    loadTargetOptions();
    refreshAll({
      targetType,
      page: 1,
      limit: 20
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, targetType, shopId]);

  const onApplyFilters = async (event: React.FormEvent) => {
    event.preventDefault();
    await refreshAll(buildFilters());
  };

  const onStartCreate = () => {
    const nextDefault = createDefaultFormState({ targetType, shopId });
    if (targetIdFilter) {
      nextDefault.targetId = targetIdFilter;
    } else if (targetType !== 'shop' && targetOptions.length === 1) {
      nextDefault.targetId = targetOptions[0].value;
      nextDefault.targetName = targetOptions[0].label;
    }

    setFormState(nextDefault);
    setEditingReviewId('');
    setIsCreateMode(true);
  };

  const onStartEdit = (review: Review) => {
    const reviewIdentifier = review.review_id || review._id;
    if (!reviewIdentifier) return;

    setEditingReviewId(reviewIdentifier);
    setIsCreateMode(false);
    setFormState({
      targetType: review.targetType || targetType,
      targetId: String(review.targetId || '').trim(),
      targetName: review.targetName || '',
      reviewerId: review.reviewerId || '',
      reviewerName: review.reviewerName || '',
      rating: toSafeNumber(review.rating, 5),
      title: review.title || '',
      comment: review.comment || '',
      status: review.status || 'published',
      verifiedPurchase: Boolean(review.verifiedPurchase),
      helpfulCount: toSafeNumber(review.helpfulCount, 0),
      responseText: review?.response?.text || ''
    });
  };

  const onCancelEdit = () => {
    setEditingReviewId('');
    setIsCreateMode(false);
    setFormState(createDefaultFormState({ targetType, shopId }));
  };

  const onSaveReview = async () => {
    if (!token) return;

    const normalizedTargetId = String(formState.targetId || '').trim();
    if (!normalizedTargetId) {
      toast.error(`${targetCopy.singular} ID is required`);
      return;
    }

    const normalizedRating = toSafeNumber(formState.rating, 0);
    if (normalizedRating < 1 || normalizedRating > 5) {
      toast.error('Rating must be between 1 and 5');
      return;
    }

    const payload = {
      targetType,
      targetId: normalizedTargetId,
      targetName: String(formState.targetName || '').trim(),
      reviewerId: String(formState.reviewerId || '').trim(),
      reviewerName: String(formState.reviewerName || '').trim() || 'Anonymous',
      rating: normalizedRating,
      title: String(formState.title || '').trim(),
      comment: String(formState.comment || '').trim(),
      status: formState.status,
      verifiedPurchase: Boolean(formState.verifiedPurchase),
      helpfulCount: Math.max(0, Math.trunc(toSafeNumber(formState.helpfulCount, 0))),
      responseText: String(formState.responseText || '').trim()
    };

    setSaving(true);
    try {
      if (isCreateMode) {
        await createReviewRating({ token, payload });
        toast.success('Review created successfully');
      } else {
        const reviewId = editingReviewId;
        if (!reviewId) {
          toast.error('Review ID is missing for update');
          return;
        }

        await updateReviewRating({
          token,
          reviewId,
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

  const onDeleteReview = async (reviewId: string) => {
    if (!token || !reviewId) return;

    const confirmed = window.confirm('Are you sure you want to delete this review?');
    if (!confirmed) return;

    try {
      await deleteReviewRating({ token, reviewId });
      toast.success('Review deleted successfully');
      await refreshAll(buildFilters());
      if (editingReviewId === reviewId) {
        onCancelEdit();
      }
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to delete review');
    }
  };

  const onToggleStatus = async (review: Review) => {
    if (!token) return;

    const reviewId = review.review_id || review._id;
    if (!reviewId) return;

    const nextStatus = review.status === 'published' ? 'hidden' : 'published';

    try {
      await changeReviewRatingStatus({ token, reviewId, status: nextStatus });
      toast.success(`Review marked as ${nextStatus}`);
      await refreshAll(buildFilters());
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to update review status');
    }
  };

  const onClearResponse = async () => {
    if (!token || isCreateMode) return;
    if (!editingReviewId) return;

    try {
      await upsertReviewRatingResponse({
        token,
        reviewId: editingReviewId,
        clearResponse: true
      });
      toast.success('Response removed');
      setFormField('responseText', '');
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
        <div className="relative overflow-hidden rounded-3xl border border-blue-200/50 bg-gradient-to-br from-white via-blue-50 to-blue-600 px-6 py-8 shadow-[0_24px_80px_rgba(59,130,246,0.15)] sm:px-8">
          <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/30 bg-blue-50/40 px-3 py-1 text-xs font-medium text-blue-700/80 backdrop-blur">
                <MessageSquare className="h-3.5 w-3.5" />
                Read-only and managed review workspace
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">{pageTitle}</h1>
              <p className="max-w-2xl text-sm leading-6 text-slate-700 sm:text-base">{targetCopy.listDescription}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => refreshAll(buildFilters())}
                className="gap-2 rounded-xl border-blue-300 bg-blue-500 text-white shadow-md hover:bg-blue-600"
              >
                <RefreshCw className="w-4 h-4 mr-1" />
                Refresh
              </Button>
              <Button
                type="button"
                onClick={onStartCreate}
                className="gap-2 rounded-xl border-blue-700 bg-slate-900 text-white shadow-md hover:bg-slate-800"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Review
              </Button>
            </div>
          </div>
        </div>

        <Card>
          <CardContent className="p-4 md:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-blue-700">{sectionBadgeLabel}</p>
                <p className="text-sm text-gray-500 mt-1">Filter and review records without leaving this page.</p>
              </div>
            </div>

            <form onSubmit={onApplyFilters} className="grid grid-cols-1 lg:grid-cols-[1.2fr_repeat(4,180px)_auto] gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(event) => setSearchText(event.target.value)}
                  placeholder="Search by review id, reviewer, title, comment"
                  className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="w-full rounded-lg border border-gray-300 py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Status</option>
                <option value="published">Published</option>
                <option value="hidden">Hidden</option>
                <option value="flagged">Flagged</option>
              </select>

              <select
                value={ratingFilter}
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
                value={hasResponseFilter}
                onChange={(event) => setHasResponseFilter(event.target.value)}
                className="w-full rounded-lg border border-gray-300 py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Responses</option>
                <option value="true">Responded</option>
                <option value="false">Pending</option>
              </select>

              <select
                value={targetIdFilter}
                onChange={(event) => setTargetIdFilter(event.target.value)}
                className="w-full rounded-lg border border-gray-300 py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={targetOptionsLoading}
              >
                <option value="">All {targetCopy.singular}s</option>
                {targetOptions.map((option) => (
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
          <StatCard
            icon={Star}
            label="Average Rating"
            value={statsLoading ? '...' : stats.averageRating.toFixed(2)}
            helper={`${stats.totalReviews || 0} total reviews`}
            accentClass="bg-blue-100 text-blue-700"
          />
          <StatCard
            icon={CheckCircle}
            label="Responded"
            value={statsLoading ? '...' : stats.respondedCount || 0}
            helper={`${stats.responseRatePercent || 0}% response rate`}
            accentClass="bg-green-100 text-green-700"
          />
          <StatCard
            icon={Clock3}
            label="Pending Responses"
            value={statsLoading ? '...' : stats.pendingResponses || 0}
            helper="Awaiting action"
            accentClass="bg-amber-100 text-amber-700"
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
            {loading ? (
              <div className="py-16 flex items-center justify-center">
                <LoadingSpinner size="lg" />
              </div>
            ) : reviews.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-500">
                No reviews found for current filters.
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
                      const reviewId = review.review_id || review._id;
                      const responseText = review?.response?.text || '';
                      const statusClass = STATUS_BADGE_CLASSES[review.status] || STATUS_BADGE_CLASSES.published;

                      return (
                        <tr key={reviewId} className="border-b last:border-0 align-top">
                          <td className="p-3 min-w-[260px]">
                            <p className="text-xs text-gray-500 font-mono">{reviewId}</p>
                            <p className="font-medium text-gray-900 mt-1">{review.title || 'Untitled review'}</p>
                            <p className="text-xs text-gray-500 mt-1">By {review.reviewerName || 'Anonymous'}</p>
                            {review.comment ? (
                              <p className="text-xs text-gray-600 mt-2 line-clamp-2">{review.comment}</p>
                            ) : null}
                          </td>
                          <td className="p-3 min-w-[220px]">
                            <p className="font-medium text-gray-900">{review.targetName || '-'}</p>
                            <p className="text-xs text-gray-500 mt-1 font-mono">{review.targetId || '-'}</p>
                          </td>
                          <td className="p-3 min-w-[160px]">
                            <RatingStars rating={toSafeNumber(review.rating, 0)} />
                          </td>
                          <td className="p-3">
                            <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${statusClass}`}>
                              {review.status || 'published'}
                            </span>
                          </td>
                          <td className="p-3 min-w-[220px]">
                            {responseText ? (
                              <div>
                                <p className="text-xs font-medium text-green-700">Responded</p>
                                <p className="text-xs text-gray-600 line-clamp-2 mt-1">{responseText}</p>
                              </div>
                            ) : (
                              <p className="text-xs text-amber-700 font-medium">Pending response</p>
                            )}
                          </td>
                          <td className="p-3 whitespace-nowrap text-xs text-gray-600">
                            {review.updatedAt ? new Date(review.updatedAt).toLocaleDateString() : '-'}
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
                                className="text-red-600 border-red-200 hover:bg-red-50"
                                onClick={() => onDeleteReview(reviewId)}
                              >
                                <Trash2 className="w-4 h-4" />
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

        {(isCreateMode || activeReview) && (
          <Card>
            <CardContent className="p-4 md:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {isCreateMode ? `Add ${targetCopy.singular} Review` : 'Edit Review'}
                  </h2>
                  {!isCreateMode && activeReview ? (
                    <p className="text-xs text-gray-500 font-mono mt-0.5">{activeReview.review_id || activeReview._id}</p>
                  ) : null}
                </div>
                <Button type="button" variant="outline" onClick={onCancelEdit}>Cancel</Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="text-sm text-gray-700">
                  {targetCopy.singular} ID
                  {targetType === 'shop' ? (
                    <input
                      type="text"
                      value={formState.targetId}
                      readOnly
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50"
                    />
                  ) : (
                    <select
                      value={formState.targetId}
                      onChange={(event) => {
                        const nextTargetId = event.target.value;
                        const matchedOption = targetOptions.find((item) => item.value === nextTargetId);
                        setFormState((prev) => ({
                          ...prev,
                          targetId: nextTargetId,
                          targetName: matchedOption?.label || prev.targetName
                        }));
                      }}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                    >
                      <option value="">Select {targetCopy.singular}</option>
                      {targetOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  )}
                </label>

                <label className="text-sm text-gray-700">
                  {targetCopy.singular} Name
                  <input
                    type="text"
                    value={formState.targetName}
                    onChange={(event) => setFormField('targetName', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>

                <label className="text-sm text-gray-700">
                  Reviewer Name
                  <input
                    type="text"
                    value={formState.reviewerName}
                    onChange={(event) => setFormField('reviewerName', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <label className="text-sm text-gray-700">
                  Reviewer ID
                  <input
                    type="text"
                    value={formState.reviewerId}
                    onChange={(event) => setFormField('reviewerId', event.target.value)}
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
                    value={formState.rating}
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
                    value={formState.helpfulCount}
                    onChange={(event) => setFormField('helpfulCount', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>

                <label className="text-sm text-gray-700">
                  Status
                  <select
                    value={formState.status}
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
                  checked={Boolean(formState.verifiedPurchase)}
                  onChange={(event) => setFormField('verifiedPurchase', event.target.checked)}
                />
                Verified purchase
              </label>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="text-sm text-gray-700">
                  Review Title
                  <input
                    type="text"
                    value={formState.title}
                    onChange={(event) => setFormField('title', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>

                <label className="text-sm text-gray-700">
                  Review Comment
                  <textarea
                    rows={3}
                    value={formState.comment}
                    onChange={(event) => setFormField('comment', event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
              </div>

              <label className="text-sm text-gray-700 block">
                Seller Response
                <textarea
                  rows={4}
                  value={formState.responseText}
                  onChange={(event) => setFormField('responseText', event.target.value)}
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
                  {!isCreateMode && activeReview?.response?.text ? (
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

        <p className="text-xs text-gray-500">
          Showing {reviews.length} of {pagination.total || 0} reviews.
        </p>
      </div>
    </>
  );
};

export default ReviewsRatingsManagementPage;
