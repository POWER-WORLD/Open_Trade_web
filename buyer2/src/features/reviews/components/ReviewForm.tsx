"use client";

import { useState } from "react";

import { StarRatingInput } from "@/components/ui/StarRatingInput";

type ReviewFormProps = {
  onSubmit: (data: {
    rating: number;
    title: string;
    reviewText: string;
    mediaUrls: string[];
  }) => Promise<void>;
  initialData?: {
    rating?: number;
    title?: string;
    reviewText?: string;
    mediaUrls?: string[];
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
  const [rating, setRating] = useState(initialData?.rating || 0);
  const [title, setTitle] = useState(initialData?.title || "");
  const [reviewText, setReviewText] = useState(initialData?.reviewText || "");
  const [mediaUrls] = useState<string[]>(initialData?.mediaUrls || []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (rating < 1) {
      setError("Please select a star rating.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ rating, title, reviewText, mediaUrls });
    } catch (err: any) {
      setError(err?.message || "Failed to submit review.");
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

      <div className="rv-form-field">
        <label className="rv-form-label">Your Rating</label>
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
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          placeholder="Tell others about your experience..."
          maxLength={4000}
          rows={5}
          disabled={submitting}
        />
        <span className="rv-form-charcount">{reviewText.length}/4000</span>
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
          className="rv-btn rv-btn--primary"
          disabled={submitting || rating < 1}
          id="submit-review-btn"
        >
          {submitting ? "Submitting..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
