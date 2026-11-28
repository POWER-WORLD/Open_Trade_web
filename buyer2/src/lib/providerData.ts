import { cache } from "react";
import type { ServiceProviderData } from "@/types/provider";
import {
  buildMarketplaceQueryPath,
  fetchMarketplaceCollection,
  fetchMarketplacePaginated,
  fetchMarketplaceSingle,
  type MarketplaceQueryParams,
  type PaginatedCollectionResult,
} from "@/lib/marketplaceApi";

// ---------------------------------------------------------------------------
// Public data-fetching functions
// ---------------------------------------------------------------------------

const PROVIDER_TAGS = ["marketplace", "providers"];

const getProvidersByQueryPath = cache(async function getProvidersByQueryPath(
  queryPath: string,
): Promise<PaginatedCollectionResult<ServiceProviderData>> {
  return fetchMarketplacePaginated<ServiceProviderData>(
    queryPath,
    "providers",
    undefined,
    { tags: PROVIDER_TAGS, revalidate: 60 },
  );
});

export async function getProvidersPage(
  params: MarketplaceQueryParams = {},
): Promise<PaginatedCollectionResult<ServiceProviderData>> {
  const queryPath = buildMarketplaceQueryPath("/providers", {
    compact: true,
    ...params,
  });
  return getProvidersByQueryPath(queryPath);
}

export const getAllProviders = cache(async function getAllProviders(
  params?: MarketplaceQueryParams,
): Promise<ServiceProviderData[]> {
  const path = params ? buildMarketplaceQueryPath("/providers", params) : "/providers";
  return fetchMarketplaceCollection<ServiceProviderData>(path, "providers", {
    tags: PROVIDER_TAGS,
    revalidate: 60,
  });
});

export const getProviderBySlug = cache(async function getProviderBySlug(slug: string): Promise<ServiceProviderData | undefined> {
  const normalizedSlug = slug.trim();
  if (!normalizedSlug) return undefined;

  return fetchMarketplaceSingle<ServiceProviderData>(
    `/providers/${encodeURIComponent(normalizedSlug)}`,
    "provider",
    { tags: PROVIDER_TAGS, revalidate: 60 },
  );
});
