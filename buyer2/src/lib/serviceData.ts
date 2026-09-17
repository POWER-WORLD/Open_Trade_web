import type { ServiceData } from "@/types/service";
import { fetchMarketplaceCollection, fetchMarketplaceSingle } from "@/lib/marketplaceApi";

export type { ServiceData } from "@/types/service";

// ---------------------------------------------------------------------------
// Normalizer — translates any backend service shape into ServiceData
// ---------------------------------------------------------------------------

function normalizeRawService(raw: Record<string, any>): ServiceData {
  const id = String(raw.service_id || raw.id || raw.serviceId || raw._id || raw.slug || "");
  const name = String(raw.service_name || '').trim() || String(raw.name || '').trim();
  const description = String(raw.service_description || raw.description || raw.summary || "").trim();
  const slug = String(raw.service_slug || raw.slug || raw.id || id);
  const providerId = String(raw.provider_id || raw.providerId || raw.shop_id || raw.shopId || raw.sellerId || "");
  const sellerId = raw.seller_id || raw.sellerId;
  const category = String(raw.service_category_id || raw.category || raw.type || "general");
  const subCategory = String(raw.service_subcategory_id || raw.subCategory || raw.subcategory || "");
  const status = String(raw.service_status || raw.status || "active");
  const price = Number(raw.service_price ?? raw.pricing?.salePrice ?? raw.pricing?.basePrice ?? raw.price ?? 0);

  const pricing: ServiceData["pricing"] = {
    type: String(
      raw.pricing?.type || raw.type || (price ? "fixed" : "fixed"),
    ),
    currency: String(raw.pricing?.currency || raw.currency || "USD"),
    basePrice: price || Number(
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

  const imageList = Array.isArray(raw.service_images) && raw.service_images.length > 0
    ? raw.service_images
    : (Array.isArray(raw.media?.images)
      ? raw.media.images
      : Array.isArray(raw.images)
        ? raw.images
        : raw.image
          ? [String(raw.image)]
          : []);

  const thumbnail = String(
    raw.media?.thumbnail ||
    raw.thumbnail ||
    imageList[0] ||
    "",
  );

  const media: ServiceData["media"] = {
    thumbnail,
    images: imageList,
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
    // Canonical fields (SSOT)
    service_id: id,
    provider_id: providerId,
    seller_id: sellerId,
    service_name: name,
    service_description: description,
    service_price: price,
    service_category_id: category,
    service_subcategory_id: subCategory,
    service_status: status,
    service_visibility: String(raw.service_visibility || raw.visibility || "public"),
    service_images: imageList,

    // UI & Client projection fields
    id,
    providerId,
    sellerId,
    sellerUserId: raw.sellerUserId,
    name,
    slug,
    category,
    subCategory,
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
    status,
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
