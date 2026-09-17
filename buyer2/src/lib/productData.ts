import type { ProductData } from "@/types/product";
import { fetchMarketplaceCollection, fetchMarketplaceSingle } from "@/lib/marketplaceApi";

export type { ProductData } from "@/types/product";

// ---------------------------------------------------------------------------
// Normalizer — translates any backend product shape into ProductData
// ---------------------------------------------------------------------------

function normalizeRawProduct(raw: Record<string, any>): ProductData {
  const id = String(raw.product_id || raw.id || raw.productId || raw._id || raw.sku || "");
  const name = String(raw.product_name || '').trim() || String(raw.name || '').trim();
  const description = String(raw.product_description || raw.description || raw.summary || "").trim();
  const slug = String(raw.product_slug || raw.slug || raw.id || id);
  const shopId = String(raw.shop_id || raw.shopId || raw.storeId || raw.sellerId || "");
  const sellerId = raw.seller_id || raw.sellerId;
  const brand = String(raw.product_brand_id || raw.brand || raw.manufacturer || "");
  const category = String(raw.product_category_id || raw.category || raw.attributes?.category || raw.attributes?.sellerType || "general");
  const subCategory = String(raw.product_subcategory_id || raw.subCategory || raw.subcategory || "");
  const status = String(raw.product_status || raw.status || "active");
  const price = Number(raw.product_price ?? raw.pricing?.listPrice ?? raw.pricing?.price ?? raw.price ?? 0);
  const discountPrice = Number(raw.product_discount_price ?? raw.pricing?.salePrice ?? raw.pricing?.discountPrice ?? raw.discountPrice ?? 0);
  const quantity = Number(raw.product_stock_quantity ?? raw.stock?.quantity ?? raw.quantity ?? raw.stock ?? 0);

  const pricing: ProductData["pricing"] = {
    currency: String(raw.pricing?.currency || raw.currency || "USD"),
    price: price || Number(raw.pricing?.listPrice || raw.pricing?.price || raw.price || 0),
    discountPrice: discountPrice || Number(raw.pricing?.salePrice || raw.pricing?.discountPrice || 0),
    discountPercent: Number(raw.pricing?.discountPercent ?? raw.discountPercent ?? 0),
  };

  const imageList = Array.isArray(raw.product_images) && raw.product_images.length > 0
    ? raw.product_images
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

  const media: ProductData["media"] = {
    thumbnail,
    images: imageList,
  };

  const stock: ProductData["stock"] = {
    inStock: Boolean(
      raw.stock?.inStock ?? raw.inStock ?? (quantity > 0),
    ),
    quantity,
    sku: String(raw.sku ?? raw.stock?.sku ?? ""),
  };

  const rawSpecs = raw.specifications ?? raw.attributes ?? {};
  const { category: _cat, subcategory: _subcat, sellerType, sellerSubType, brand: _br, ...restSpecs } = rawSpecs;

  return {
    // Canonical fields (SSOT)
    product_id: id,
    shop_id: shopId,
    seller_id: sellerId,
    product_name: name,
    product_slug: slug,
    product_description: description,
    product_price: price,
    product_discount_price: discountPrice,
    product_category_id: category,
    product_subcategory_id: subCategory,
    product_brand_id: brand,
    product_status: status,
    product_visibility: String(raw.product_visibility || raw.visibility || "public"),
    product_stock_quantity: quantity,
    product_images: imageList,

    // UI & Client projection fields
    id,
    shopId,
    sellerId,
    sellerUserId: raw.sellerUserId,
    name,
    slug,
    brand,
    category,
    subCategory,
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
    status,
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
