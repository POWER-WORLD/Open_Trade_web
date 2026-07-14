import { urlsConfig } from '../config/urls.config';
import { authConfig } from '../config/auth.config';

export function dispatchReviewSyncEvent(eventType: string, reviewId: string, payload: any) {
  const sellerBackendUrl = (urlsConfig.backend.seller || '').replace(/\/+$/, '');
  if (!sellerBackendUrl) {
    console.warn(`[Review Sync] Seller backend URL not configured. Skipping sync for ${reviewId}.`);
    return;
  }

  const url = `${sellerBackendUrl}/api/internal/reviews/sync`;

  Promise.resolve().then(async () => {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-service-key': authConfig.internalServiceKeys.seller
        },
        body: JSON.stringify({ eventType, reviewId, payload }),
      });

      if (!response.ok) {
        const text = await response.text();
        console.warn(`[Review Sync] Seller backend returned error: ${response.status} - ${text}`);
      }
    } catch (err: any) {
      console.error(`[Review Sync] Failed to post sync event for ${reviewId}:`, err.message || err);
    }
  });
}
