import { cache } from "react";
import type { ServiceProviderData } from "@/types/provider";
import { fetchMarketplaceCollection, fetchMarketplaceSingle } from "@/lib/marketplaceApi";

// ---------------------------------------------------------------------------
// Public data-fetching functions
// ---------------------------------------------------------------------------

const PROVIDER_TAGS = ["marketplace", "providers"];

export const getAllProviders = cache(async function getAllProviders(): Promise<ServiceProviderData[]> {
  return fetchMarketplaceCollection<ServiceProviderData>("/providers", "providers", {
    tags: PROVIDER_TAGS,
    revalidate: 60,
  });
});

export const getProviderBySlug = cache(async function getProviderBySlug(slug: string): Promise<ServiceProviderData | undefined> {
  const normalizedSlug = slug.trim();
  if (!normalizedSlug) return undefined;

  // Try direct single-item fetch first
  const direct = await fetchMarketplaceSingle<ServiceProviderData>(
    `/providers/${encodeURIComponent(normalizedSlug)}`,
    "provider",
  );

  if (direct) {
    return direct;
  }

  // Fallback: search in full collection case-insensitively
  const target = normalizedSlug.toLowerCase();
  const providers = await getAllProviders();
  return providers.find(
    (provider) =>
      (provider.provider_id && provider.provider_id.toLowerCase() === target) ||
      (provider.id && provider.id.toLowerCase() === target) ||
      (provider.slug && provider.slug.toLowerCase() === target),
  );
});
