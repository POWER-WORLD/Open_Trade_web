import type { ServiceData } from "@/types/service";
import { fetchMarketplaceCollection, fetchMarketplaceSingle } from "@/lib/marketplaceApi";

export type { ServiceData } from "@/types/service";

// ---------------------------------------------------------------------------
// Canonical Data Fetching (Zero Normalization, Exact Variables)
// ---------------------------------------------------------------------------

const SERVICE_TAGS = ["marketplace", "services"];

export async function getAllServices(): Promise<ServiceData[]> {
  return fetchMarketplaceCollection<ServiceData>(
    "/services",
    "services",
    { tags: SERVICE_TAGS, revalidate: 60 },
  );
}

export async function getServiceById(service_id: string): Promise<ServiceData | undefined> {
  const direct = await fetchMarketplaceSingle<ServiceData>(
    `/services/${encodeURIComponent(service_id)}`,
    "service",
  );

  if (direct) {
    return direct;
  }

  const services = await getAllServices();
  return services.find(
    (service) => service.service_id === service_id || service.service_slug === service_id,
  );
}
