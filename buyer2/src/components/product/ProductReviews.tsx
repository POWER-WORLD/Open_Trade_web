"use client";

import type { ProductDetailReview, ProductRatingBreakdown } from "@/hooks/useProductDetail";

type ProductReviewsProps = {
  averageRating: number;
  reviewsCount: number;
  ratingBreakdown: ProductRatingBreakdown[];
  reviews: ProductDetailReview[];
};

export function ProductReviews({ averageRating, reviewsCount, ratingBreakdown, reviews }: ProductReviewsProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-slate-900">Ratings and Reviews</h3>
          <p className="mt-1 text-sm text-slate-600">{reviewsCount.toLocaleString()} verified opinions from buyers</p>
        </div>

        <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400">
          <i className="fa-regular fa-pen-to-square text-xs" />
          Write a review
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-4xl font-bold text-slate-900">{averageRating.toFixed(1)}</p>
          <p className="mt-1 text-sm text-slate-600">Average rating</p>

          <div className="mt-4 space-y-2">
            {ratingBreakdown.map((item) => (
              <div key={item.stars} className="flex items-center gap-2 text-xs text-slate-600">
                <span className="w-10">{item.stars} star</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: `${item.percentage}%` }} />
                </div>
                <span className="w-10 text-right">{item.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {reviews.map((review) => (
            <article key={review.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">{review.author}</p>
                <p className="text-xs text-slate-500">{review.date}</p>
              </div>

              <div className="mt-1 flex items-center gap-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
                  <i className="fa-solid fa-star text-[10px]" />
                  {review.rating.toFixed(1)}
                </span>
                {review.verifiedPurchase ? <span className="text-emerald-600">Verified Purchase</span> : null}
              </div>

              <h4 className="mt-2 text-sm font-medium text-slate-900">{review.title}</h4>
              <p className="mt-1 text-sm leading-6 text-slate-600">{review.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
