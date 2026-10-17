import { useMemo } from "react";

import type { NewFilterState } from "@/components/layout/new/newFilterTypes";
import { PRODUCT_CARD_GRID_CLASS } from "@/constants/cardLayout";
import { ProductCard } from "@/features/products/components/ProductCard";
import type { ProductData } from "@/types/product";
import { getProductDetailHref } from "@/utils/detailRoutes";
import { formatMoney } from "@/utils/formatters";

type NewProductsProps = {
  productsData: ProductData[];
  filters: NewFilterState;
};

const NEW_ITEMS_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const REFERENCE_NOW_MS = Date.now();

const isWithinLastWeek = (createdAt: string | undefined, nowMs: number) => {
  if (!createdAt) {
    return false;
  }

  const createdMs = new Date(createdAt).getTime();

  if (Number.isNaN(createdMs)) {
    return false;
  }

  const delta = nowMs - createdMs;
  return delta >= 0 && delta <= NEW_ITEMS_WINDOW_MS;
};

export function NewProducts({ productsData, filters }: NewProductsProps) {
  const newProducts = useMemo(() => {
    const search_query = filters.searchQuery.trim().toLowerCase();

    const filtered = productsData.filter((product) => {
      if (!isWithinLastWeek(product.createdAt, REFERENCE_NOW_MS)) {
        return false;
      }

      if (filters.minRating > 0 && (product.rating ?? 0) < filters.minRating) {
        return false;
      }

      const inStock = product.stock?.inStock ?? (product.product_stock_quantity !== undefined ? product.product_stock_quantity > 0 : true);
      if (filters.showAvailableOnly && !inStock) {
        return false;
      }

      if (search_query) {
        const haystack = `${product.product_name || product.name || ""} ${product.brand || ""} ${product.category || ""} ${product.subCategory || ""} ${product.product_description || product.description || ""} ${(product.tags || []).join(" ")}`.toLowerCase();

        if (!haystack.includes(search_query)) {
          return false;
        }
      }

      return true;
    });

    return filtered.sort((a, b) => {
      const priceA = a.product_discount_price || a.pricing?.discountPrice || a.product_price || a.pricing?.price || 0;
      const priceB = b.product_discount_price || b.pricing?.discountPrice || b.product_price || b.pricing?.price || 0;

      if (filters.sortBy === "rating_desc") {
        return (b.rating ?? 0) - (a.rating ?? 0);
      }

      if (filters.sortBy === "price_low_high") {
        return priceA - priceB;
      }

      if (filters.sortBy === "price_high_low") {
        return priceB - priceA;
      }

      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [productsData, filters]);

  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Newly Added Products</h2>
        <p className="text-sm text-slate-600 sm:text-base">Fresh products added in the last 7 days.</p>
      </header>

      {newProducts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">No new items available.</div>
      ) : (
        <div className={`grid ${PRODUCT_CARD_GRID_CLASS}`}>
          {newProducts.map((product) => {
            const hasDiscount = product.product_discount_price > 0 && product.product_discount_price < product.product_price;
            const discountPercent = product.pricing?.discountPercent ?? (hasDiscount && product.product_price > 0 ? Math.round(((product.product_price - product.product_discount_price) / product.product_price) * 100) : 0);
            const shippingDays = product.shipping?.estimatedDays || "3-5";
            const shippingText = product.shipping?.freeShipping
              ? `Free shipping · ${shippingDays} days`
              : `$4.99 shipping · ${shippingDays} days`;
            const stockQuantity = product.stock?.quantity ?? product.product_stock_quantity ?? 0;
            const stockText = (product.stock?.inStock ?? (stockQuantity > 0)) ? `${stockQuantity} left` : "Out of stock";
            const currency = product.pricing?.currency || "INR";

            return (
              <div key={product.product_id} className="transition-transform duration-200 hover:-translate-y-0.5">
                <ProductCard
                  product_id={product.product_id}
                  product_name={product.product_name}
                  product_price={product.product_price}
                  product_discount_price={product.product_discount_price}
                  product_images={product.product_images}
                  shop_id={product.shop_id}
                  seller_id={product.seller_id}
                  href={getProductDetailHref(product.product_slug || product.product_id)}
                  image={product.product_images?.[0] || product.media?.thumbnail}
                  discountBadge={hasDiscount && discountPercent > 0 ? `${discountPercent}% OFF` : "NEW"}
                  storeName={product.brand}
                  title={product.product_name}
                  rating={product.rating}
                  price={formatMoney(hasDiscount ? product.product_discount_price : product.product_price, currency)}
                  oldPrice={hasDiscount ? formatMoney(product.product_price, currency) : undefined}
                  shippingText={shippingText}
                  stockText={stockText}
                  actionLabel="View Product"
                  fluidLayout
                />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
