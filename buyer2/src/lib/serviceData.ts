import { cache } from "react";
import type { ServiceData } from "@/types/service";
import {
  buildMarketplaceQueryPath,
  fetchMarketplaceCollection,
  fetchMarketplacePaginated,
  fetchMarketplaceSingle,
  type MarketplaceQueryParams,
  type PaginatedCollectionResult,
} from "@/lib/marketplaceApi";

export type { ServiceData } from "@/types/service";

// ---------------------------------------------------------------------------
// Canonical Data Fetching (Zero Normalization, Exact Variables)
// ---------------------------------------------------------------------------

const SERVICE_TAGS = ["marketplace", "services"];

const getServicesByQueryPath = cache(async function getServicesByQueryPath(
  queryPath: string,
): Promise<PaginatedCollectionResult<ServiceData>> {
  return fetchMarketplacePaginated<ServiceData>(
    queryPath,
    "services",
    undefined,
    { tags: SERVICE_TAGS, revalidate: 60 },
  );
});

export async function getServicesPage(
  params: MarketplaceQueryParams = {},
): Promise<PaginatedCollectionResult<ServiceData>> {
  const queryPath = buildMarketplaceQueryPath("/services", {
    compact: true,
    ...params,
  });
  return getServicesByQueryPath(queryPath);
}

export const getAllServices = cache(async function getAllServices(
  params?: MarketplaceQueryParams,
): Promise<ServiceData[]> {
  const path = params ? buildMarketplaceQueryPath("/services", params) : "/services";
  return fetchMarketplaceCollection<ServiceData>(
    path,
    "services",
    { tags: SERVICE_TAGS, revalidate: 60 },
  );
});

export const getServiceById = cache(async function getServiceById(service_id: string): Promise<ServiceData | undefined> {
  const normalizedId = service_id.trim();
  if (!normalizedId) return undefined;

  return fetchMarketplaceSingle<ServiceData>(
    `/services/${encodeURIComponent(normalizedId)}`,
    "service",
    { tags: SERVICE_TAGS, revalidate: 60 },
  );
});
