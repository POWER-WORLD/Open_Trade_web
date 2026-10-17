export type ProductMedia = {
  thumbnail: string;
  images: string[];
};

export type ProductPricing = {
  currency: string;
  price: number;
  discountPrice: number;
  discountPercent: number;
};

export type ProductStock = {
  inStock: boolean;
  quantity: number;
  sku: string;
};

export type ProductVariant = {
  name: string;
  options: string[];
};

export type ProductShipping = {
  freeShipping: boolean;
  estimatedDays: string;
};

export type ProductData = {
  // Canonical fields (SSOT)
  product_id: string;
  shop_id: string;
  seller_id?: string;
  product_name: string;
  product_slug: string;
  product_description: string;
  product_price: number;
  product_discount_price: number;
  product_category_id: string;
  product_subcategory_id: string;
  product_brand_id: string;
  product_status: string;
  product_visibility: string;
  product_stock_quantity: number;
  product_images: string[];

  // Legacy / projection fields (optional for compatibility)
  id?: string;
  shopId?: string;
  shop_name?: string;
  shopName?: string;
  sellerId?: string;
  sellerUserId?: string;
  name?: string;
  slug?: string;
  brand?: string;
  category?: string;
  subCategory?: string;
  description?: string;
  media?: ProductMedia;
  pricing?: ProductPricing;
  stock?: ProductStock;
  variants?: ProductVariant[];
  specifications?: Record<string, string>;
  rating?: number;
  reviewsCount?: number;
  soldCount?: number;
  shipping?: ProductShipping;
  warranty?: string;
  tags?: string[];
  status?: string;
  createdAt?: string;
  updatedAt?: string;
};
