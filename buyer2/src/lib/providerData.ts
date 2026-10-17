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
  // Try direct single-item fetch first
  const direct = await fetchMarketplaceSingle<ServiceProviderData>(
    `/providers/${encodeURIComponent(slug)}`,
    "provider",
  );

  if (direct) {
    return direct;
  }

  // Fallback: search in full collection
  const providers = await getAllProviders();
  return providers.find(
    (provider) => provider.provider_id === slug,
  );
});
