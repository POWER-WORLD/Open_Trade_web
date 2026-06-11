/**
 * Dispatches a marketplace sync event asynchronously to the buyer backend (server2).
 * This is non-blocking (fire-and-forget) to ensure seller database transactions
 * are never delayed or aborted due to sync network issues.
 * 
 * @param {string} eventType - The type of sync event (e.g. ProductCreated, ProductUpdated)
 * @param {string} entityId - The ID of the modified entity
 */
export function dispatchSyncEvent(eventType, entityId) {
  const base = process.env.MARKETPLACE_API_BASE_URL || 'http://localhost:5002/api';
  const url = `${base.replace(/\/+$/, '')}/marketplace/sync/event`;

  // Start the sync request asynchronously in a fire-and-forget manner
  Promise.resolve().then(() => {
    fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ eventType, entityId }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const text = await res.text();
          console.warn(`[Sync Dispatch] Received non-2xx response from ${url}: ${res.status} - ${text}`);
        }
      })
      .catch((err) => {
        console.error(`[Sync Dispatch] Network error calling sync endpoint ${url}:`, err.message);
      });
  });
}
