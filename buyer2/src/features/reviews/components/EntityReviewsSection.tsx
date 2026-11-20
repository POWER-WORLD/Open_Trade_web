"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { StarRatingDisplay } from "@/components/ui/StarRatingDisplay";
import { RatingBreakdown } from "@/components/ui/RatingBreakdown";
import { ReviewForm } from "./ReviewForm";
import { ReviewsList } from "./ReviewsList";
import {
  getEntityReviews,
  getEntityRatingStats,
  createReview,
  updateReview,
  deleteReview,
  voteReview,
  reportReview,
  checkReviewEligibility,
} from "@/features/reviews/api/reviewApi";
import {
  calculateAverageRating,
  calculateRatingBreakdownMap,
  formatReviewCount,
} from "@/features/reviews/utils/reviewCalculations";
import type { EntityType, ReviewData, RatingStats } from "@/types/review";
import { useAuthContext } from "@/contexts/AuthContext";

export type EntityReviewsSectionProps = {
  entityType: EntityType;
  entityId: string;
  shop_id?: string;
  seller_id?: string;
};

export function EntityReviewsSection({
  entityType,
  entityId,
  shop_id = "",
  seller_id = "",
}: EntityReviewsSectionProps) {
  const resolved_shop_id = shop_id;
  const resolved_seller_id = seller_id;
  const { token, currentUser } = useAuthContext();
  const buyer_id = (currentUser?.buyer_id as string) || "";

  const [reviews, setReviews] = useState<ReviewData[]>([]);
  const [stats, setStats] = useState<RatingStats>({
    average_rating: 0,
    total_reviews: 0,
    rating_breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sort, setSort] = useState("latest");
  const [ratingFilter, setRatingFilter] = useState<number | undefined>();
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingReview, setEditingReview] = useState<ReviewData | null>(null);
  const [canReview, setCanReview] = useState(false);
  const [existingReviewId, setExistingReviewId] = useState<string | null>(null);
  const [eligibilityReason, setEligibilityReason] = useState<string>("");

  const loadReviews = useCallback(
    async (pg = page, s = sort, rf = ratingFilter) => {
      setLoading(true);
      try {
        const result = await getEntityReviews(entityType, entityId, {
          page: pg,
          limit: 10,
          sort: s,
          review_rating: rf,
        });
        const data = result?.data || result;
        setReviews(data?.reviews || []);
        setTotalPages(data?.pagination?.totalPages || 1);
      } catch {
        setReviews([]);
      } finally {
        setLoading(false);
      }
    },
    [entityType, entityId, page, sort, ratingFilter],
  );

  const loadStats = useCallback(async () => {
    try {
      const result = await getEntityRatingStats(entityType, entityId);
      const data = result?.data?.stats || result?.data || result;
      const rawAvg = Number(data?.average_rating);
      const rawTotal = Number(data?.total_reviews);

      setStats({
        average_rating: Number.isFinite(rawAvg) && rawAvg >= 0 ? rawAvg : 0,
        total_reviews: Number.isFinite(rawTotal) && rawTotal >= 0 ? rawTotal : 0,
        rating_breakdown: data?.rating_breakdown || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      });
    } catch {
      setStats({
        average_rating: 0,
        total_reviews: 0,
        rating_breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      });
    }
  }, [entityType, entityId]);

  const loadEligibility = useCallback(async () => {
    if (!token) {
      setCanReview(false);
      setEligibilityReason("");
      return;
    }
    try {
      const result = await checkReviewEligibility(entityType, entityId);
      const data = result?.data || result;
      setCanReview(data?.can_review ?? true);
      setExistingReviewId(data?.existing_review_id || null);
      setEligibilityReason(data?.eligibility_reason || "");
    } catch {
      setCanReview(true);
      setEligibilityReason("");
    }
  }, [token, entityType, entityId]);

  // Public reviews & stats only re-fetch on entity or filter changes
  useEffect(() => {
    void loadReviews(1, sort, ratingFilter);
    void loadStats();
  }, [entityType, entityId, loadReviews, loadStats, sort, ratingFilter]);

  // Auth eligibility checks run independently without re-fetching public reviews
  useEffect(() => {
    void loadEligibility();
  }, [loadEligibility]);

  // Dynamic calculations fallback when stats are not precomputed but reviews are loaded
  const effectiveTotalReviews = useMemo(() => {
    if (stats.total_reviews > 0) return stats.total_reviews;
    return reviews.length;
  }, [stats.total_reviews, reviews.length]);

  const effectiveAverageRating = useMemo(() => {
    if (stats.total_reviews > 0) return stats.average_rating;
    if (reviews.length > 0) {
      return calculateAverageRating(reviews, 1);
    }
    return 0;
  }, [stats.total_reviews, stats.average_rating, reviews]);

  const effectiveBreakdown = useMemo(() => {
    if (stats.total_reviews > 0) return stats.rating_breakdown;
    if (reviews.length > 0) {
      return calculateRatingBreakdownMap(reviews);
    }
    return stats.rating_breakdown || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  }, [stats.total_reviews, stats.rating_breakdown, reviews]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    loadReviews(newPage, sort, ratingFilter);
  };

  const handleSortChange = (newSort: string) => {
    setSort(newSort);
    setPage(1);
    loadReviews(1, newSort, ratingFilter);
  };

  const handleRatingFilter = (r?: number) => {
    setRatingFilter(r);
    setPage(1);
    loadReviews(1, sort, r);
  };

  const handleSubmitReview = async (data: {
    review_rating: number;
    review_title: string;
    review_description: string;
    review_images: string[];
  }) => {
    if (editingReview) {
      await updateReview(editingReview.review_id || editingReview._id || "", {
        review_rating: data.review_rating,
        review_title: data.review_title,
        review_description: data.review_description,
        review_images: data.review_images,
      });
    } else {
      await createReview({
        review_entity_type: entityType,
        review_entity_id: entityId,
        shop_id: resolved_shop_id,
        seller_id: resolved_seller_id,
        review_rating: data.review_rating,
        review_title: data.review_title,
        review_description: data.review_description,
        review_images: data.review_images,
      });
    }
    setShowForm(false);
    setEditingReview(null);
    loadReviews(1, sort, ratingFilter);
    loadStats();
    loadEligibility();
  };

  const handleEdit = (review: ReviewData) => {
    setEditingReview(review);
    setShowForm(true);
  };

  const handleDelete = async (review_id: string) => {
    if (!confirm("Are you sure you want to delete this review?")) return;
    try {
      await deleteReview(review_id);
      loadReviews(page, sort, ratingFilter);
      loadStats();
      loadEligibility();
    } catch {
      // ignore
    }
  };

  const handleVote = async (review_id: string, voteType: "helpful" | "unhelpful") => {
    if (!token) return;
    try {
      await voteReview(review_id, voteType);
      loadReviews(page, sort, ratingFilter);
    } catch {
      // ignore
    }
  };

  const handleReport = async (review_id: string) => {
    if (!token) return;
    try {
      await reportReview(review_id, "inappropriate");
    } catch {
      // ignore
    }
  };

  return (
    <section className="rv-section" id="reviews-section">
      <h2 className="rv-section-title">Ratings & Reviews</h2>

      <div className="rv-section-summary">
        <div className="rv-section-rating-big">
          <span className="rv-section-avg">{effectiveAverageRating.toFixed(1)}</span>
          <StarRatingDisplay rating={effectiveAverageRating} size="md" showValue={false} />
          <span className="rv-section-total">
            {formatReviewCount(effectiveTotalReviews)}
          </span>
          {effectiveTotalReviews === 0 && (
            <span className="text-xs font-medium text-slate-400 mt-1">No reviews yet</span>
          )}
        </div>
        <RatingBreakdown
          breakdown={effectiveBreakdown}
          totalReviews={effectiveTotalReviews}
          showZeroState
        />
        {token && canReview && (
          <div className="rv-section-cta">
            <button
              type="button"
              className="rv-btn rv-btn--primary"
              onClick={() => {
                setEditingReview(null);
                setShowForm(true);
              }}
              id="write-review-btn"
            >
              ✍️ Write a Review
            </button>
          </div>
        )}
        {token && existingReviewId && !canReview && (
          <p className="rv-section-existing">You have already reviewed this item.</p>
        )}
        {token && !canReview && !existingReviewId && (
          <p className="rv-section-existing">
            {eligibilityReason === "not_completed"
              ? "Complete your order or booking to write a review."
              : "Reviews are currently locked for this item."}
          </p>
        )}
        {!token && (
          <p className="rv-section-login">Log in to write a review.</p>
        )}
      </div>

      {showForm && (
        <div className="rv-section-form-wrapper">
          <ReviewForm
            onSubmit={handleSubmitReview}
            initialData={
              editingReview
                ? {
                    review_rating: editingReview.review_rating,
                    review_title: editingReview.review_title,
                    review_description: editingReview.review_description,
                    review_images: editingReview.review_images,
                  }
                : undefined
            }
            submitLabel={editingReview ? "Update Review" : "Submit Review"}
            onCancel={() => {
              setShowForm(false);
              setEditingReview(null);
            }}
          />
        </div>
      )}

      <ReviewsList
        reviews={reviews}
        totalReviews={effectiveTotalReviews}
        page={page}
        totalPages={totalPages}
        sort={sort}
        ratingFilter={ratingFilter}
        buyer_id={buyer_id}
        onPageChange={handlePageChange}
        onSortChange={handleSortChange}
        onRatingFilter={handleRatingFilter}
        onVote={token ? handleVote : undefined}
        onReport={token ? handleReport : undefined}
        onEdit={handleEdit}
        onDelete={handleDelete}
        loading={loading}
      />
    </section>
  );
}
