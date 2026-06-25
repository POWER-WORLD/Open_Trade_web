import type { ServiceData } from "@/types/service";
import { fetchMarketplaceCollection, fetchMarketplaceSingle } from "@/lib/marketplaceApi";

export type { ServiceData } from "@/types/service";

// ---------------------------------------------------------------------------
// Normalizer — translates any backend service shape into ServiceData
// ---------------------------------------------------------------------------

function normalizeRawService(raw: Record<string, any>): ServiceData {
  const id = String(raw.id || raw.serviceId || raw.service_id || raw._id || raw.slug || "");
  const name = String(raw.serviceName || raw.name || raw.title || raw.productName || "").trim();
  const description = String(raw.description || raw.summary || "").trim();

  const pricing: ServiceData["pricing"] = {
    type: String(
      raw.pricing?.type || raw.type || (raw.price ? raw.type || "fixed" : "fixed"),
    ),
    currency: String(raw.pricing?.currency || raw.currency || "USD"),
    basePrice: Number(
      raw.pricing?.salePrice ||
      raw.pricing?.listPrice ||
      raw.pricing?.basePrice ||
      raw.price ||
      raw.basePrice ||
      0,
    ),
    hourlyRate: Number(raw.pricing?.hourlyRate ?? raw.hourlyRate ?? 0),
    inspectionFee: Number(raw.pricing?.inspectionFee ?? raw.inspectionFee ?? 0),
    discountPercent: Number(raw.pricing?.discountPercent ?? raw.discountPercent ?? 0),
  };

  const media: ServiceData["media"] = {
    thumbnail: String(
      raw.media?.thumbnail ||
      raw.thumbnail ||
      (Array.isArray(raw.images) ? raw.images[0] : raw.image) ||
      "",
    ),
    images: Array.isArray(raw.media?.images)
      ? raw.media.images
      : Array.isArray(raw.images)
        ? raw.images
        : raw.image
          ? [String(raw.image)]
          : [],
  };

  const duration: ServiceData["duration"] = {
    estimatedMinutes: Number(
      raw.duration?.estimatedMinutes ?? raw.estimatedMinutes ?? raw.estimated_time_minutes ?? 60,
    ),
    maxMinutes: Number(
      raw.duration?.maxMinutes ?? raw.maxMinutes ?? raw.max_time_minutes ?? 180,
    ),
  };

  const availability: ServiceData["availability"] = {
    days: Array.isArray(raw.availability?.days)
      ? raw.availability.days
      : Array.isArray(raw.days)
        ? raw.days
        : [],
    timeSlots: Array.isArray(raw.availability?.timeSlots)
      ? raw.availability.timeSlots
      : Array.isArray(raw.timeSlots)
        ? raw.timeSlots
        : [],
    emergencyAvailable: Boolean(
      raw.availability?.emergencyAvailable ?? raw.emergencyAvailable ?? raw.isEmergency ?? false,
    ),
  };

  return {
    id,
    providerId: String(raw.providerId || raw.shopId || raw.sellerId || raw.provider || ""),
    sellerId: raw.sellerId,
    sellerUserId: raw.sellerUserId,
    name,
    slug: String(raw.slug || raw.id || id),
    category: String(raw.category || raw.type || "general"),
    subCategory: String(raw.subCategory || raw.subcategory || raw.sub_category || ""),
    description,
    media,
    pricing,
    duration,
    availability,
    serviceAreas: Array.isArray(raw.serviceAreas)
      ? raw.serviceAreas
      : raw.location
        ? [String(raw.location)]
        : [],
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

// ---------------------------------------------------------------------------
// Public data-fetching functions
// ---------------------------------------------------------------------------

const SERVICE_TAGS = ["marketplace", "services"];

export async function getAllServices(): Promise<ServiceData[]> {
  const raw = await fetchMarketplaceCollection<Record<string, any>>(
    "/services",
    "services",
    { tags: SERVICE_TAGS },
  );
  return raw.map((item) => normalizeRawService(item as Record<string, any>));
}

export async function getServiceById(idOrSlug: string): Promise<ServiceData | undefined> {
  // Try direct single-item fetch first (avoid fetching the entire collection)
  const direct = await fetchMarketplaceSingle<Record<string, any>>(
    `/services/${encodeURIComponent(idOrSlug)}`,
    "service",
  );

  if (direct) {
    return normalizeRawService(direct as Record<string, any>);
  }

  // Fallback: search in full collection
  const services = await getAllServices();
  return services.find(
    (service) => service.id === idOrSlug || service.slug === idOrSlug,
  );
}
