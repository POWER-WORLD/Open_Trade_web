"use client";

import { useState } from "react";

import { StarRatingDisplay } from "@/components/ui/StarRatingDisplay";
import type { ReviewData } from "@/features/reviews/api/reviewApi";

type ReviewCardProps = {
  review: ReviewData;
  isOwn?: boolean;
  onEdit?: (review: ReviewData) => void;
  onDelete?: (reviewId: string) => void;
  onVote?: (reviewId: string, voteType: "helpful" | "unhelpful") => void;
  onReport?: (reviewId: string) => void;
};

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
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

  const reviewId = review.review_id || review._id || "";
  const comment = review.comment || "";
  const isLong = comment.length > 300;
  const displayComment = isLong && !expanded ? comment.slice(0, 300) + "..." : comment;

  return (
    <article className="rv-card" id={`review-${reviewId}`}>
      <div className="rv-card-header">
        <div className="rv-card-avatar">
          {(review.reviewerName || "A").charAt(0).toUpperCase()}
        </div>
        <div className="rv-card-meta">
          <div className="rv-card-name-row">
            <span className="rv-card-name">{review.reviewerName || "Anonymous"}</span>
            {review.verifiedPurchase && (
              <span className="rv-badge rv-badge--verified">✓ Verified</span>
            )}
            {review.isEdited && (
              <span className="rv-badge rv-badge--edited">Edited</span>
            )}
          </div>
          <div className="rv-card-rating-row">
            <StarRatingDisplay rating={review.rating} size="xs" showValue={false} />
            <span className="rv-card-time">{timeAgo(review.createdAt)}</span>
          </div>
        </div>
      </div>

      {review.title && <h4 className="rv-card-title">{review.title}</h4>}

      {comment && (
        <div className="rv-card-body">
          <p className="rv-card-text">{displayComment}</p>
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

      {review.mediaUrls && review.mediaUrls.length > 0 && (
        <div className="rv-card-images">
          {review.mediaUrls.map((url, i) => (
            <img
              key={i}
              src={url}
              alt={`Review image ${i + 1}`}
              className="rv-card-image"
              loading="lazy"
            />
          ))}
        </div>
      )}

      {review.response?.text && (
        <div className="rv-card-response">
          <span className="rv-card-response-label">Seller Response</span>
          <p className="rv-card-response-text">{review.response.text}</p>
          {review.response.respondedAt && (
            <span className="rv-card-response-time">
              {timeAgo(review.response.respondedAt)}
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
                onClick={() => onVote(reviewId, "helpful")}
                title="Helpful"
              >
                👍 {review.helpfulCount || 0}
              </button>
              <button
                type="button"
                className="rv-vote-btn"
                onClick={() => onVote(reviewId, "unhelpful")}
                title="Not helpful"
              >
                👎 {review.unhelpfulCount || 0}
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
                      onReport(reviewId);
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
              <button
                type="button"
                className="rv-btn rv-btn--small rv-btn--danger"
                onClick={() => onDelete(reviewId)}
              >
                Delete
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
