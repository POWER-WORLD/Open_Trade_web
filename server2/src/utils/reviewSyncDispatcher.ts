/**
 * Review sync dispatcher - Deprecated.
 * Reviews are strictly mastered in Buyer DB (server2).
 * Seller backend queries reviews dynamically via server2 /api/internal/reviews.
 */
export function dispatchReviewSyncEvent(
  eventType?: string,
  reviewId?: string,
  payload?: unknown,
): void {
  // No-op: eliminates dual-write replication to seller backend database
  void eventType;
  void reviewId;
  void payload;
}
