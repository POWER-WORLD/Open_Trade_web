"use client";

import { useCallback, useEffect, useState } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { SkeletonBlock } from "@/components/ui/SkeletonLoader";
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
          review_entity_type: entityType as EntityType | undefined || undefined,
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
  }, [entityFilter, loadReviews]);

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
    review_rating: number;
    review_title: string;
    review_description: string;
    review_images: string[];
  }) => {
    if (!editingReview) return;
    const reviewId = editingReview.review_id;
    await updateReview(reviewId, {
      review_rating: data.review_rating,
      review_title: data.review_title,
      review_description: data.review_description,
      review_images: data.review_images,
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
                review_rating: editingReview.review_rating,
                review_title: editingReview.review_title,
                review_description: editingReview.review_description,
                review_images: editingReview.review_images,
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
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <SkeletonBlock rounded="full" className="h-10 w-10 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <SkeletonBlock rounded="md" className="h-4 w-1/3" />
                      <SkeletonBlock rounded="md" className="h-3.5 w-1/4" />
                    </div>
                  </div>
                  <SkeletonBlock rounded="md" className="h-4 w-3/4" />
                  <SkeletonBlock rounded="md" className="h-4 w-1/2" />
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
                  const reviewId = review.review_id;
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
