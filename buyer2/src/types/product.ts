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
  id: string;
  shopId: string;
  sellerId?: string;
  sellerUserId?: string;
  name: string;
  slug: string;
  brand: string;
  category: string;
  subCategory: string;
  description: string;
  media: ProductMedia;
  pricing: ProductPricing;
  stock: ProductStock;
  variants?: ProductVariant[];
  specifications?: Record<string, string>;
  rating: number;
  reviewsCount: number;
  soldCount: number;
  shipping: ProductShipping;
  warranty?: string;
  tags: string[];
  status: string;
  createdAt: string;
  updatedAt: string;
};
