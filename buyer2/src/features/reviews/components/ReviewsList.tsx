"use client";

import { useState } from "react";

import { ReviewCard } from "./ReviewCard";
import type { ReviewData } from "@/features/reviews/api/reviewApi";

type ReviewsListProps = {
  reviews: ReviewData[];
  totalReviews: number;
  page: number;
  totalPages: number;
  sort: string;
  ratingFilter?: number;
  buyerId?: string;
  onPageChange: (page: number) => void;
  onSortChange: (sort: string) => void;
  onRatingFilter: (rating?: number) => void;
  onVote?: (reviewId: string, voteType: "helpful" | "unhelpful") => void;
  onReport?: (reviewId: string) => void;
  onEdit?: (review: ReviewData) => void;
  onDelete?: (reviewId: string) => void;
  loading?: boolean;
};

const SORT_OPTIONS = [
  { value: "latest", label: "Latest" },
  { value: "highest", label: "Highest Rated" },
  { value: "lowest", label: "Lowest Rated" },
  { value: "helpful", label: "Most Helpful" },
];

export function ReviewsList({
  reviews,
  totalReviews,
  page,
  totalPages,
  sort,
  ratingFilter,
  buyerId,
  onPageChange,
  onSortChange,
  onRatingFilter,
  onVote,
  onReport,
  onEdit,
  onDelete,
  loading = false,
}: ReviewsListProps) {
  return (
    <div className="rv-list" id="reviews-list">
      <div className="rv-list-controls">
        <div className="rv-list-sort">
          <label className="rv-list-sort-label">Sort by:</label>
          <select
            className="rv-list-select"
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="rv-list-filter">
          <button
            type="button"
            className={`rv-filter-chip ${!ratingFilter ? "rv-filter-chip--active" : ""}`}
            onClick={() => onRatingFilter(undefined)}
          >
            All
          </button>
          {[5, 4, 3, 2, 1].map((star) => (
            <button
              key={star}
              type="button"
              className={`rv-filter-chip ${ratingFilter === star ? "rv-filter-chip--active" : ""}`}
              onClick={() => onRatingFilter(star)}
            >
              {star}★
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="rv-list-loading">
          <div className="rv-spinner" />
          <p>Loading reviews...</p>
        </div>
      ) : reviews.length === 0 ? (
        <div className="rv-list-empty">
          <p className="rv-list-empty-text">
            {ratingFilter
              ? `No ${ratingFilter}-star reviews yet.`
              : "No reviews yet. Be the first to share your experience!"}
          </p>
        </div>
      ) : (
        <>
          <div className="rv-list-items">
            {reviews.map((review) => {
              const reviewId = review.review_id || review._id || "";
              const isOwn = Boolean(buyerId && review.buyerId === buyerId);
              return (
                <ReviewCard
                  key={reviewId}
                  review={review}
                  isOwn={isOwn}
                  onVote={onVote}
                  onReport={onReport}
                  onEdit={isOwn ? onEdit : undefined}
                  onDelete={isOwn ? onDelete : undefined}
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
                onClick={() => onPageChange(page - 1)}
              >
                ← Previous
              </button>
              <span className="rv-pagination-info">
                Page {page} of {totalPages} ({totalReviews} reviews)
              </span>
              <button
                type="button"
                className="rv-pagination-btn"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
