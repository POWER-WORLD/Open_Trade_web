"use client";

import { useCallback, useEffect, useState } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ReviewCard } from "@/features/reviews/components/ReviewCard";
import { ReviewForm } from "@/features/reviews/components/ReviewForm";
import {
  getBuyerReviews,
  updateReview,
  deleteReview,
  type EntityType,
  type ReviewData,
} from "@/features/reviews/api/reviewApi";

const ENTITY_TABS: { value: string; label: string }[] = [
  { value: "", label: "All" },
  { value: "product", label: "Products" },
  { value: "service", label: "Services" },
  { value: "shop", label: "Shops" },
  { value: "provider", label: "Providers" },
];

export default function MyReviewsPage() {
  const [reviews, setReviews] = useState<ReviewData[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [entityFilter, setEntityFilter] = useState("");
  const [editingReview, setEditingReview] = useState<ReviewData | null>(null);

  const loadReviews = useCallback(
    async (pg = 1, entityType = entityFilter) => {
      setLoading(true);
      try {
        const result = await getBuyerReviews({
          page: pg,
          limit: 10,
          entityType: entityType as EntityType | undefined || undefined,
        });
        const data = result?.data || result;
        setReviews(data?.reviews || []);
        setTotalPages(data?.pagination?.totalPages || 1);
        setTotal(data?.pagination?.total || 0);
      } catch {
        setReviews([]);
      } finally {
        setLoading(false);
      }
    },
    [entityFilter],
  );

  useEffect(() => {
    loadReviews(1, entityFilter);
  }, [entityFilter]);

  const handleEdit = (review: ReviewData) => {
    setEditingReview(review);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (reviewId: string) => {
    if (!confirm("Are you sure you want to delete this review?")) return;
    try {
      await deleteReview(reviewId);
      loadReviews(page, entityFilter);
    } catch {
      // ignore
    }
  };

  const handleUpdateReview = async (data: {
    rating: number;
    title: string;
    reviewText: string;
    mediaUrls: string[];
  }) => {
    if (!editingReview) return;
    const reviewId = editingReview.review_id || editingReview._id || "";
    await updateReview(reviewId, {
      rating: data.rating,
      title: data.title,
      reviewText: data.reviewText,
      mediaUrls: data.mediaUrls,
    });
    setEditingReview(null);
    loadReviews(page, entityFilter);
  };

  return (
    <RequireAuth>
      <AccountPageShell
        title="My Reviews"
        subtitle="Manage your ratings and reviews across the marketplace."
      >
        {editingReview && (
          <article className="rv-edit-panel rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 mb-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Edit Review</h3>
            <ReviewForm
              onSubmit={handleUpdateReview}
              initialData={{
                rating: editingReview.rating,
                title: editingReview.title,
                reviewText: editingReview.comment,
                mediaUrls: editingReview.mediaUrls,
              }}
              submitLabel="Update Review"
              onCancel={() => setEditingReview(null)}
            />
          </article>
        )}

        <div className="rv-my-tabs mb-5">
          {ENTITY_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              className={`rv-filter-chip ${entityFilter === tab.value ? "rv-filter-chip--active" : ""}`}
              onClick={() => {
                setEntityFilter(tab.value);
                setPage(1);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          {loading ? (
            <div className="space-y-4 animate-pulse">
              {[1, 2].map((i) => (
                <div key={i} className="rounded-xl border border-slate-200 p-4 bg-slate-50 space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-slate-200 flex-shrink-0" />
                    <div className="space-y-1.5 flex-1 max-w-xs">
                      <div className="h-4 w-1/3 rounded bg-slate-200" />
                      <div className="h-3.5 w-1/4 rounded bg-slate-200" />
                    </div>
                  </div>
                  <div className="h-4 w-3/4 rounded bg-slate-200" />
                  <div className="h-4 w-1/2 rounded bg-slate-200" />
                </div>
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <div className="rv-list-empty">
              <p className="rv-list-empty-text">
                You haven&apos;t written any reviews yet.
              </p>
            </div>
          ) : (
            <>
              <p className="text-xs text-slate-500 mb-4">{total} review{total !== 1 ? "s" : ""}</p>
              <div className="rv-list-items">
                {reviews.map((review) => {
                  const reviewId = review.review_id || review._id || "";
                  return (
                    <ReviewCard
                      key={reviewId}
                      review={review}
                      isOwn
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                    />
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="rv-pagination">
                  <button
                    type="button"
                    className="rv-pagination-btn"
                    disabled={page <= 1}
                    onClick={() => {
                      setPage(page - 1);
                      loadReviews(page - 1, entityFilter);
                    }}
                  >
                    ← Previous
                  </button>
                  <span className="rv-pagination-info">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className="rv-pagination-btn"
                    disabled={page >= totalPages}
                    onClick={() => {
                      setPage(page + 1);
                      loadReviews(page + 1, entityFilter);
                    }}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </article>
      </AccountPageShell>
    </RequireAuth>
  );
}
