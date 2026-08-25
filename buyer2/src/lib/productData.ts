import type { ProductData } from "@/types/product";
import { fetchMarketplaceCollection, fetchMarketplaceSingle } from "@/lib/marketplaceApi";

export type { ProductData } from "@/types/product";

// ---------------------------------------------------------------------------
// Normalizer — translates any backend product shape into ProductData
// ---------------------------------------------------------------------------

function normalizeRawProduct(raw: Record<string, any>): ProductData {
  const id = String(raw.id || raw.productId || raw.product_id || raw._id || raw.sku || "");
  const name = String(raw.productName || raw.name || raw.title || "").trim();
  const description = String(raw.description || raw.summary || "").trim();

  const pricing: ProductData["pricing"] = {
    currency: String(raw.pricing?.currency || raw.currency || "USD"),
    price: Number(raw.pricing?.listPrice || raw.pricing?.price || raw.price || raw.listPrice || 0),
    discountPrice: Number(raw.pricing?.salePrice || raw.pricing?.discountPrice || raw.discountPrice || raw.salePrice || 0),
    discountPercent: Number(raw.pricing?.discountPercent ?? raw.discountPercent ?? 0),
  };

  const media: ProductData["media"] = {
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

  const stock: ProductData["stock"] = {
    inStock: Boolean(
      raw.stock?.inStock ?? raw.inStock ?? (typeof raw.stock === "number" ? raw.stock > 0 : true),
    ),
    quantity: Number(raw.stock?.quantity ?? raw.quantity ?? raw.stock ?? 0),
    sku: String(raw.sku ?? raw.stock?.sku ?? ""),
  };

    const rawSpecs = raw.specifications ?? raw.attributes ?? {};
    const { category, subcategory, sellerType, sellerSubType, brand, ...restSpecs } = rawSpecs;

  return {
    id,
    shopId: String(raw.shopId || raw.storeId || raw.sellerId || ""),
    sellerId: raw.sellerId,
    sellerUserId: raw.sellerUserId,
    name,
    slug: String(raw.slug || raw.id || id),
    brand: String(raw.brand || brand || raw.manufacturer || ""),
    category: String(raw.category || raw.attributes?.category || raw.attributes?.sellerType || raw.department || "general"),
    subCategory: String(raw.subCategory || raw.subcategory || raw.attributes?.subcategory || raw.attributes?.sellerSubType || ""),
    description,
    media,
    pricing,
    stock,
    variants: raw.variants ?? [],
    specifications: restSpecs,
    rating: Number(raw.rating ?? 4.2),
    reviewsCount: Number(raw.reviewsCount ?? raw.reviews_count ?? 0),
    soldCount: Number(raw.soldCount ?? raw.sales ?? 0),
    shipping: raw.shipping ?? {
      freeShipping: Boolean(raw.freeShipping ?? false),
      estimatedDays: raw.estimatedShippingDays ?? "3-7",
    },
    warranty: raw.warranty || (rawSpecs.warrantyMonths ? `${rawSpecs.warrantyMonths} Months ${rawSpecs.warrantyType || ''}`.trim() : undefined),
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    status: String(raw.status ?? "active"),
    createdAt: String(raw.createdAt ?? raw.created_at ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? raw.updated_at ?? new Date().toISOString()),
  };
}

// ---------------------------------------------------------------------------
// Public data-fetching functions
// ---------------------------------------------------------------------------

const PRODUCT_TAGS = ["marketplace", "products"];

export async function getAllProducts(): Promise<ProductData[]> {
  const raw = await fetchMarketplaceCollection<Record<string, any>>(
    "/products",
    "products",
    { tags: PRODUCT_TAGS },
  );
  return raw.map((item) => normalizeRawProduct(item as Record<string, any>));
}

export async function getProductById(idOrSlug: string): Promise<ProductData | undefined> {
  // Try direct single-item fetch first
  const direct = await fetchMarketplaceSingle<Record<string, any>>(
    `/products/${encodeURIComponent(idOrSlug)}`,
    "product",
  );

  if (direct) {
    return normalizeRawProduct(direct as Record<string, any>);
  }

  // Fallback: search in full collection
  const products = await getAllProducts();
  return products.find(
    (product) => product.id === idOrSlug || product.slug === idOrSlug,
  );
}
