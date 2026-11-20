import { cache } from "react";
import type { ServiceData } from "@/types/service";
import { fetchMarketplaceCollection, fetchMarketplaceSingle } from "@/lib/marketplaceApi";

export type { ServiceData } from "@/types/service";

// ---------------------------------------------------------------------------
// Canonical Data Fetching (Zero Normalization, Exact Variables)
// ---------------------------------------------------------------------------

const SERVICE_TAGS = ["marketplace", "services"];

export const getAllServices = cache(async function getAllServices(): Promise<ServiceData[]> {
  return fetchMarketplaceCollection<ServiceData>(
    "/services",
    "services",
    { tags: SERVICE_TAGS, revalidate: 60 },
  );
});

export const getServiceById = cache(async function getServiceById(service_id: string): Promise<ServiceData | undefined> {
  const normalizedId = service_id.trim();
  if (!normalizedId) return undefined;

  const direct = await fetchMarketplaceSingle<ServiceData>(
    `/services/${encodeURIComponent(normalizedId)}`,
    "service",
  );

  if (direct) {
    return direct;
  }

  const target = normalizedId.toLowerCase();
  const services = await getAllServices();
  return services.find(
    (service) =>
      (service.service_id && service.service_id.toLowerCase() === target) ||
      (service.service_slug && service.service_slug.toLowerCase() === target) ||
      (service.id && service.id.toLowerCase() === target) ||
      (service.slug && service.slug.toLowerCase() === target),
  );
});
