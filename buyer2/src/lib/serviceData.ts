import type { ServiceData } from "@/types/service";
import { fetchMarketplaceCollection } from "@/lib/marketplaceApi";

export type { ServiceData } from "@/types/service";

function normalizeRawService(raw: Record<string, any>): ServiceData {
  const id = String(raw.id || raw.serviceId || raw._id || raw.slug || "");
  const name = String(raw.serviceName || raw.name || raw.title || raw.productName || raw.name || "").trim();
  const description = String(raw.description || raw.summary || "").trim();

  const pricing = {
    type: String((raw.pricing && raw.pricing.type) || raw.type || (raw.price ? (raw.type || "fixed") : "fixed")),
    currency: String((raw.pricing && raw.pricing.currency) || raw.currency || "USD"),
    basePrice: Number((raw.pricing && (raw.pricing.salePrice ?? raw.pricing.listPrice ?? raw.pricing.basePrice)) ?? raw.price ?? raw.basePrice ?? 0),
    hourlyRate: Number((raw.pricing && raw.pricing.hourlyRate) ?? raw.hourlyRate ?? 0),
    inspectionFee: Number((raw.pricing && raw.pricing.inspectionFee) ?? raw.inspectionFee ?? 0),
    discountPercent: Number((raw.pricing && raw.pricing.discountPercent) ?? raw.discountPercent ?? 0),
  };

  const media = {
    thumbnail: String((raw.media && raw.media.thumbnail) || raw.thumbnail || (Array.isArray(raw.images) ? raw.images[0] : raw.image) || ""),
    images: Array.isArray(raw.media?.images)
      ? raw.media.images
      : Array.isArray(raw.images)
      ? raw.images
      : raw.image
      ? [String(raw.image)]
      : [],
  };

  const duration = {
    estimatedMinutes: Number(raw.duration?.estimatedMinutes ?? raw.estimatedMinutes ?? raw.estimated_time_minutes ?? 60),
    maxMinutes: Number(raw.duration?.maxMinutes ?? raw.maxMinutes ?? raw.max_time_minutes ?? 180),
  };

  const availability = {
    days: Array.isArray(raw.availability?.days) ? raw.availability.days : Array.isArray(raw.days) ? raw.days : [],
    timeSlots: Array.isArray(raw.availability?.timeSlots) ? raw.availability.timeSlots : Array.isArray(raw.timeSlots) ? raw.timeSlots : [],
    emergencyAvailable: Boolean(raw.availability?.emergencyAvailable ?? raw.emergencyAvailable ?? raw.isEmergency ?? false),
  };

  return {
    id,
    providerId: String(raw.providerId || raw.shopId || raw.sellerId || raw.provider || ""),
    sellerId: raw.sellerId,
    sellerUserId: raw.sellerUserId,
    name,
    slug: String(raw.slug || raw.id || id),
    category: String(raw.category || raw.type || raw.category || "general"),
    subCategory: String(raw.subCategory || raw.subcategory || raw.sub_category || ""),
    description,
    media,
    pricing,
    duration,
    availability,
    serviceAreas: Array.isArray(raw.serviceAreas) ? raw.serviceAreas : raw.location ? [String(raw.location)] : [],
    features: raw.features ?? raw.attributes?.features ?? [],
    requirements: raw.requirements ?? [],
    process: raw.process ?? [],
    rating: Number(raw.rating ?? 4.2),
    reviewsCount: Number(raw.reviewsCount ?? raw.reviews_count ?? 0),
    bookingCount: Number(raw.bookingCount ?? raw.bookings ?? raw.bookingsCount ?? 0),
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    status: String(raw.status ?? "active"),
    createdAt: String(raw.createdAt ?? raw.created_at ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? raw.updated_at ?? new Date().toISOString()),
  };
}

export async function getAllServices(): Promise<ServiceData[]> {
  const raw = await fetchMarketplaceCollection<Record<string, any>>("/services");
  return raw.map((item) => normalizeRawService(item as Record<string, any>));
}

export async function getServiceById(idOrSlug: string): Promise<ServiceData | undefined> {
  const services = await getAllServices();
  return services.find((service) => service.id === idOrSlug || service.slug === idOrSlug);
}
