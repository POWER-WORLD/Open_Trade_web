import type { ServiceData } from "@/types/service";
import { fetchMarketplaceCollection } from "@/lib/marketplaceApi";

export type { ServiceData } from "@/types/service";

export async function getAllServices(): Promise<ServiceData[]> {
  return fetchMarketplaceCollection<ServiceData>("/services");
}

export async function getServiceById(idOrSlug: string): Promise<ServiceData | undefined> {
  const services = await getAllServices();
  return services.find((service) => service.id === idOrSlug || service.slug === idOrSlug);
}
