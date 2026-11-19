"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ReviewCard } from "@/features/reviews/components/ReviewCard";
import {
  getBuyerReviews,
  updateReview,
  deleteReview,
} from "@/features/reviews/api/reviewApi";
import type { EntityType, ReviewData } from "@/types/review";

// Dynamically import on-demand ReviewForm to reduce initial bundle
const ReviewForm = dynamic(
  () => import("@/features/reviews/components/ReviewForm").then((mod) => mod.ReviewForm),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-36 w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    ),
  },
);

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
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Network Request Cancellation & Clean Unmount Abort
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let isMounted = true;
    setLoading(true);

    async function fetchReviews() {
      try {
        const result = await getBuyerReviews({
          page,
          limit: 10,
          review_entity_type: (entityFilter as EntityType | undefined) || undefined,
        });

        if (!controller.signal.aborted && isMounted) {
          const data = result?.data || result;
          setReviews(data?.reviews || []);
          setTotalPages(data?.pagination?.totalPages || 1);
          setTotal(data?.pagination?.total || 0);
        }
      } catch {
        if (!controller.signal.aborted && isMounted) {
          setReviews([]);
        }
      } finally {
        if (!controller.signal.aborted && isMounted) {
          setLoading(false);
        }
      }
    }

    void fetchReviews();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [page, entityFilter, refreshTrigger]);

  const handleEdit = useCallback((review: ReviewData) => {
    setEditingReview(review);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleDelete = useCallback(
    async (review_id: string) => {
      if (!confirm("Are you sure you want to delete this review?")) return;
      try {
        await deleteReview(review_id);
        setRefreshTrigger((prev) => prev + 1);
      } catch {
        // ignore
      }
    },
    [],
  );

  const handleUpdateReview = useCallback(
    async (data: {
      review_rating: number;
      review_title: string;
      review_description: string;
      review_images: string[];
    }) => {
      if (!editingReview) return;
      const review_id = editingReview.review_id;
      await updateReview(review_id, {
        review_rating: data.review_rating,
        review_title: data.review_title,
        review_description: data.review_description,
        review_images: data.review_images,
      });
      setEditingReview(null);
      setRefreshTrigger((prev) => prev + 1);
    },
    [editingReview],
  );

  const handleCloseEdit = useCallback(() => {
    setEditingReview(null);
  }, []);

  const editInitialData = useMemo(() => {
    if (!editingReview) return undefined;
    return {
      review_rating: editingReview.review_rating,
      review_title: editingReview.review_title,
      review_description: editingReview.review_description,
      review_images: editingReview.review_images,
    };
  }, [editingReview]);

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
              initialData={editInitialData}
              submitLabel="Update Review"
              onCancel={handleCloseEdit}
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
            <div className="h-56 sm:h-64 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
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
                {reviews.map((review) => (
                  <ReviewCard
                    key={review.review_id}
                    review={review}
                    isOwn
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="rv-pagination">
                  <button
                    type="button"
                    className="rv-pagination-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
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
                    onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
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
