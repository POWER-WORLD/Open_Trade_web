import type { ServiceProviderData } from "@/types/provider";
import { fetchMarketplaceCollection } from "@/lib/marketplaceApi";

export async function getAllProviders(): Promise<ServiceProviderData[]> {
  return fetchMarketplaceCollection<ServiceProviderData>("/providers");
}

export async function getProviderBySlug(slug: string): Promise<ServiceProviderData | undefined> {
  const providers = await getAllProviders();
  return providers.find((provider) => provider.slug === slug);
}
