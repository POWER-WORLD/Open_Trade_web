"use client";

import Image from "next/image";
import { useState } from "react";

import { StarRatingDisplay } from "@/components/ui/StarRatingDisplay";
import type { ReviewData } from "@/types/review";
import { shouldUnoptimizeImage } from "@/utils/imageSource";

export type ReviewCardProps = {
  review: ReviewData;
  isOwn?: boolean;
  onEdit?: (review: ReviewData) => void;
  onDelete?: (review_id: string) => void;
  onVote?: (review_id: string, voteType: "helpful" | "unhelpful") => void;
  onReport?: (review_id: string) => void;
};

function timeAgo(dateStr: string | null | undefined): string {
  if (!dateStr) return "Recently";
  const then = new Date(dateStr).getTime();
  if (Number.isNaN(then)) return "Recently";

  const now = Date.now();
  const diff = Math.max(0, now - then);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function ReviewCard({
  review,
  isOwn = false,
  onEdit,
  onDelete,
  onVote,
  onReport,
}: ReviewCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [showReportConfirm, setShowReportConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const review_id = review.review_id;
  const description = review.review_description || "";
  const isLong = description.length > 300;
  const displayDescription = isLong && !expanded ? description.slice(0, 300) + "..." : description;
  const reviewerInitial = (review.reviewer_name?.trim() || "A").charAt(0).toUpperCase();

  return (
    <article className="rv-card" id={`review-${review_id}`}>
      <div className="rv-card-header">
        <div className="rv-card-avatar">
          {reviewerInitial}
        </div>
        <div className="rv-card-meta">
          <div className="rv-card-name-row">
            <span className="rv-card-name">{review.reviewer_name?.trim() || "Anonymous"}</span>
            {review.is_verified_purchase && (
              <span className="rv-badge rv-badge--verified">✓ Verified</span>
            )}
          </div>
          <div className="rv-card-rating-row">
            <StarRatingDisplay rating={review.review_rating} size="xs" showValue={false} />
            <span className="rv-card-time">
              {timeAgo(review.createdAt)}
              {review.is_edited ? " · Edited" : ""}
            </span>
          </div>
        </div>
      </div>

      {review.review_title && <h4 className="rv-card-title">{review.review_title}</h4>}

      {description && (
        <div className="rv-card-body">
          <p className="rv-card-text">{displayDescription}</p>
          {isLong && (
            <button
              type="button"
              className="rv-card-expand"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? "Show less" : "Read more"}
            </button>
          )}
        </div>
      )}

      {review.review_images && review.review_images.length > 0 && (
        <div className="rv-card-images">
          {review.review_images.map((url, i) => (
            <Image
              key={i}
              src={url}
              alt={`Review image ${i + 1}`}
              width={72}
              height={72}
              className="rv-card-image"
              unoptimized={shouldUnoptimizeImage(url)}
            />
          ))}
        </div>
      )}

      {review.response?.text && (
        <div className="rv-card-response">
          <span className="rv-card-response-label">Seller Response</span>
          <p className="rv-card-response-text">{review.response.text}</p>
          {review.response.responded_at && (
            <span className="rv-card-response-time">
              {timeAgo(review.response.responded_at)}
            </span>
          )}
        </div>
      )}

      <div className="rv-card-footer">
        <div className="rv-card-votes">
          {onVote && !isOwn && (
            <>
              <button
                type="button"
                className="rv-vote-btn"
                onClick={() => onVote(review_id, "helpful")}
                title="Helpful"
              >
                👍 {Math.max(0, review.helpful_count || 0)}
              </button>
              <button
                type="button"
                className="rv-vote-btn"
                onClick={() => onVote(review_id, "unhelpful")}
                title="Not helpful"
              >
                👎 {Math.max(0, review.unhelpful_count || 0)}
              </button>
            </>
          )}
          {!isOwn && onReport && (
            <>
              {showReportConfirm ? (
                <span className="rv-report-confirm">
                  Report this review?{" "}
                  <button
                    type="button"
                    className="rv-report-yes"
                    onClick={() => {
                      onReport(review_id);
                      setShowReportConfirm(false);
                    }}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    className="rv-report-no"
                    onClick={() => setShowReportConfirm(false)}
                  >
                    No
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="rv-vote-btn rv-vote-btn--report"
                  onClick={() => setShowReportConfirm(true)}
                  title="Report"
                >
                  🚩
                </button>
              )}
            </>
          )}
        </div>

        {isOwn && (
          <div className="rv-card-own-actions">
            {onEdit && (
              <button
                type="button"
                className="rv-btn rv-btn--small rv-btn--ghost"
                onClick={() => onEdit(review)}
              >
                Edit
              </button>
            )}
            {onDelete && (
              showDeleteConfirm ? (
                <span className="rv-report-confirm">
                  Delete review?{" "}
                  <button
                    type="button"
                    className="rv-report-yes"
                    onClick={() => {
                      onDelete(review_id);
                      setShowDeleteConfirm(false);
                    }}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    className="rv-report-no"
                    onClick={() => setShowDeleteConfirm(false)}
                  >
                    No
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="rv-btn rv-btn--small rv-btn--danger"
                  onClick={() => setShowDeleteConfirm(true)}
                >
                  Delete
                </button>
              )
            )}
          </div>
        )}
      </div>
    </article>
  );
}
