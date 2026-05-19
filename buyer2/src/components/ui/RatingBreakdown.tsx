"use client";

type RatingBreakdownProps = {
  breakdown: Record<number, number>;
  totalReviews: number;
};

export function RatingBreakdown({ breakdown, totalReviews }: RatingBreakdownProps) {
  return (
    <div className="rv-breakdown">
      {[5, 4, 3, 2, 1].map((star) => {
        const count = breakdown[star] || 0;
        const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
        return (
          <div key={star} className="rv-breakdown-row">
            <span className="rv-breakdown-label">{star}★</span>
            <div className="rv-breakdown-bar">
              <div
                className="rv-breakdown-bar-fill"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="rv-breakdown-count">{count}</span>
          </div>
        );
      })}
    </div>
  );
}
