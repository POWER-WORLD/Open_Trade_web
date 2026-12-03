"use client";

import { useState } from "react";

import { StarRatingInput } from "@/components/ui/StarRatingInput";
import { CircularSpinner } from "@/components/ui/SkeletonLoader";

export type ReviewFormProps = {
  onSubmit: (data: {
    review_rating: number;
    review_title: string;
    review_description: string;
    review_images: string[];
  }) => Promise<void>;
  initialData?: {
    review_rating?: number;
    review_title?: string;
    review_description?: string;
    review_images?: string[];
  };
  submitLabel?: string;
  onCancel?: () => void;
};

export function ReviewForm({
  onSubmit,
  initialData,
  submitLabel = "Submit Review",
  onCancel,
}: ReviewFormProps) {
  const [rating, setRating] = useState(initialData?.review_rating || 0);
  const [title, setTitle] = useState(initialData?.review_title || "");
  const [reviewDescription, setReviewDescription] = useState(initialData?.review_description || "");
  const [reviewImages] = useState<string[]>(initialData?.review_images || []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (rating < 1 || rating > 5) {
      setError("Please select a star rating between 1 and 5.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        review_rating: rating,
        review_title: title.trim(),
        review_description: reviewDescription.trim(),
        review_images: reviewImages,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rv-form" id="review-form">
      {error && (
        <div className="rv-form-error" role="alert">
          {error}
        </div>
      )}

      <div className="rv-form-field" role="group" aria-labelledby="review-rating-label">
        <span id="review-rating-label" className="rv-form-label">Your Rating</span>
        <StarRatingInput value={rating} onChange={setRating} size="lg" disabled={submitting} />
      </div>

      <div className="rv-form-field">
        <label className="rv-form-label" htmlFor="review-title">
          Title <span className="rv-form-optional">(optional)</span>
        </label>
        <input
          id="review-title"
          type="text"
          className="rv-form-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Summarize your experience"
          maxLength={180}
          disabled={submitting}
        />
      </div>

      <div className="rv-form-field">
        <label className="rv-form-label" htmlFor="review-text">
          Your Review
        </label>
        <textarea
          id="review-text"
          className="rv-form-textarea"
          value={reviewDescription}
          onChange={(e) => setReviewDescription(e.target.value)}
          placeholder="Tell others about your experience..."
          maxLength={4000}
          rows={5}
          disabled={submitting}
        />
        <span className="rv-form-charcount">{reviewDescription.length}/4000</span>
      </div>

      <div className="rv-form-actions">
        {onCancel && (
          <button
            type="button"
            className="rv-btn rv-btn--ghost"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="rv-btn rv-btn--primary inline-flex items-center justify-center gap-2"
          disabled={submitting || rating < 1 || rating > 5}
          aria-busy={submitting}
          id="submit-review-btn"
        >
          {submitting && <CircularSpinner sizeClass="h-4 w-4" colorClass="border-white" />}
          <span>{submitting ? "Submitting..." : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}
