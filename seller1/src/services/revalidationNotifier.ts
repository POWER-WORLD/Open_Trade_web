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
    "http://localhost:3002"
  ).replace(/\/+$/, "");

  return url;
};

const REVALIDATION_PATH = "/api/revalidate";

/**
 * Notifies the buyer storefront to revalidate cached data.
 *
 * This function is **fire-and-forget** — it never throws or blocks
 * the calling code. Failures are logged but silently swallowed.
 *
 * @param tags - One or more cache tags to invalidate
 *               (e.g. "products", "services")
 */
export async function notifyBuyerRevalidation(
  ...tags: RevalidationTag[]
): Promise<void> {
  const buyerBaseUrl = getBuyerBaseUrl();

  if (!buyerBaseUrl) {
    if (typeof window !== "undefined") {
      console.warn(
        "[RevalidationNotifier] NEXT_PUBLIC_BUYER_URL is not configured. Skipping revalidation.",
      );
    }
    return;
  }

  const url = `${buyerBaseUrl}${REVALIDATION_PATH}`;
  const secret = process.env.REVALIDATION_SECRET || "";

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (secret) {
      headers["x-revalidation-secret"] = secret;
    }

    // Fire-and-forget: do not await in a way that blocks the caller
    fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ tags }),
    }).catch((err) => {
      console.warn(
        `[RevalidationNotifier] Failed to notify buyer revalidation (non-critical):`,
        err instanceof Error ? err.message : err,
      );
    });
  } catch (err) {
    // Outer catch for synchronous failures (e.g. URL construction)
    console.warn(
      `[RevalidationNotifier] Unexpected error (non-critical):`,
      err instanceof Error ? err.message : err,
    );
  }
}
