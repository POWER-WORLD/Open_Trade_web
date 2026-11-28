/**
 * Revalidation Notifier
 *
 * Sends a fire-and-forget POST to the buyer storefront's revalidation
 * endpoint after any seller data mutation (create / update / delete).
 *
 * This ensures the buyer site shows fresh data without requiring
 * a manual page reload.
 *
 * The notification is non-blocking — if it fails (network issue,
 * buyer app is down, etc.), the seller operation still succeeds.
 */

type RevalidationTag = "products" | "services" | "shops" | "providers";

const getBuyerBaseUrl = (): string => {
  const url = (
    process.env.NEXT_PUBLIC_BUYER_FRONTEND_URL ||
    process.env.NEXT_PUBLIC_BUYER_URL ||
    process.env.NEXT_PUBLIC_BUYER_BASE_URL ||
    ""
  ).replace(/\/+$/, "");

  return url;
};

const REVALIDATION_PATH = "/api/revalidate";

/**
 * Notifies the buyer storefront to revalidate cached data.
 *
 * This function is **fire-and-forget** — it never throws or blocks
 * the calling code. When client-side revalidation is not explicitly
 * configured, it performs a safe no-op.
 *
 * @param tags - One or more cache tags to invalidate
 *               (e.g. "products", "services")
 */
export async function notifyBuyerRevalidation(
  ...tags: RevalidationTag[]
): Promise<void> {
  if (process.env.NEXT_PUBLIC_ENABLE_CLIENT_REVALIDATION !== "true") {
    return;
  }

  const buyerBaseUrl = getBuyerBaseUrl();
  if (!buyerBaseUrl) {
    return;
  }

  const url = `${buyerBaseUrl}${REVALIDATION_PATH}`;

  try {
    fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ tags }),
    }).catch(() => {
      // Fire-and-forget non-critical background notification
    });
  } catch {
    // Fire-and-forget non-critical background notification
  }
}
