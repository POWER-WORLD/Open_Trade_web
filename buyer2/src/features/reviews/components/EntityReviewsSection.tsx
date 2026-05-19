"use client";

import { useCallback, useEffect, useState } from "react";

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
  type EntityType,
  type ReviewData,
  type RatingStats,
} from "@/features/reviews/api/reviewApi";
import { useAuthContext } from "@/contexts/AuthContext";

type EntityReviewsSectionProps = {
  entityType: EntityType;
  entityId: string;
  shopId: string;
  sellerId?: string;
};

export function EntityReviewsSection({
  entityType,
  entityId,
  shopId,
  sellerId = "",
}: EntityReviewsSectionProps) {
  const { token, currentUser } = useAuthContext();
  const buyerId = (currentUser?.buyer_id as string) || "";

  const [reviews, setReviews] = useState<ReviewData[]>([]);
  const [stats, setStats] = useState<RatingStats>({
    averageRating: 0,
    totalReviews: 0,
    ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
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
          rating: rf,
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
    [entityType, entityId],
  );

  const loadStats = useCallback(async () => {
    try {
      const result = await getEntityRatingStats(entityType, entityId);
      const data = result?.data?.stats || result?.data || result;
      setStats({
        averageRating: data?.averageRating || 0,
        totalReviews: data?.totalReviews || 0,
        ratingBreakdown: data?.ratingBreakdown || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      });
    } catch {
      // keep defaults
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
      setCanReview(data?.canReview ?? true);
      setExistingReviewId(data?.existingReviewId || null);
      setEligibilityReason(data?.eligibilityReason || "");
    } catch {
      setCanReview(true);
      setEligibilityReason("");
    }
  }, [token, entityType, entityId]);

  useEffect(() => {
    loadReviews(1, sort, ratingFilter);
    loadStats();
    loadEligibility();
  }, [entityType, entityId, token]);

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
    rating: number;
    title: string;
    reviewText: string;
    mediaUrls: string[];
  }) => {
    if (editingReview) {
      await updateReview(editingReview.review_id || editingReview._id || "", {
        rating: data.rating,
        title: data.title,
        reviewText: data.reviewText,
        mediaUrls: data.mediaUrls,
      });
    } else {
      await createReview({
        entityType,
        entityId,
        shopId,
        sellerId,
        rating: data.rating,
        title: data.title,
        reviewText: data.reviewText,
        mediaUrls: data.mediaUrls,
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

  const handleDelete = async (reviewId: string) => {
    if (!confirm("Are you sure you want to delete this review?")) return;
    try {
      await deleteReview(reviewId);
      loadReviews(page, sort, ratingFilter);
      loadStats();
      loadEligibility();
    } catch {
      // ignore
    }
  };

  const handleVote = async (reviewId: string, voteType: "helpful" | "unhelpful") => {
    if (!token) return;
    try {
      await voteReview(reviewId, voteType);
      loadReviews(page, sort, ratingFilter);
    } catch {
      // ignore
    }
  };

  const handleReport = async (reviewId: string) => {
    if (!token) return;
    try {
      await reportReview(reviewId, "inappropriate");
    } catch {
      // ignore
    }
  };

  return (
    <section className="rv-section" id="reviews-section">
      <h2 className="rv-section-title">Ratings & Reviews</h2>

      <div className="rv-section-summary">
        <div className="rv-section-rating-big">
          <span className="rv-section-avg">{stats.averageRating.toFixed(1)}</span>
          <StarRatingDisplay rating={stats.averageRating} size="md" showValue={false} />
          <span className="rv-section-total">{stats.totalReviews} reviews</span>
        </div>
        <RatingBreakdown
          breakdown={stats.ratingBreakdown}
          totalReviews={stats.totalReviews}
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
                    rating: editingReview.rating,
                    title: editingReview.title,
                    reviewText: editingReview.comment,
                    mediaUrls: editingReview.mediaUrls,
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
        totalReviews={stats.totalReviews}
        page={page}
        totalPages={totalPages}
        sort={sort}
        ratingFilter={ratingFilter}
        buyerId={buyerId}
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
