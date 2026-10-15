import { useMemo } from "react";

import type { NewFilterState } from "@/components/layout/new/newFilterTypes";
import { PRODUCT_CARD_GRID_CLASS } from "@/constants/cardLayout";
import { ProductCard } from "@/features/products/components/ProductCard";
import type { ProductData } from "@/types/product";
import { getProductDetailHref } from "@/utils/detailRoutes";

type NewProductsProps = {
  productsData: ProductData[];
  filters: NewFilterState;
};

const NEW_ITEMS_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const REFERENCE_NOW_MS = Date.now();

const formatMoney = (value: number, currency: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);

const isWithinLastWeek = (createdAt: string, nowMs: number) => {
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

      if (filters.minRating > 0 && product.rating < filters.minRating) {
        return false;
      }

      if (filters.showAvailableOnly && !product.stock.inStock) {
        return false;
      }

      if (search_query) {
        const haystack = `${product.product_name} ${product.brand} ${product.category} ${product.subCategory} ${product.product_description} ${product.tags.join(" ")}`.toLowerCase();

        if (!haystack.includes(search_query)) {
          return false;
        }
      }

      return true;
    });

    return filtered.sort((a, b) => {
      const hasDiscountA = a.pricing.discountPrice > 0 && a.pricing.discountPrice < a.pricing.price;
      const hasDiscountB = b.pricing.discountPrice > 0 && b.pricing.discountPrice < b.pricing.price;
      const priceA = hasDiscountA ? a.pricing.discountPrice : a.pricing.price;
      const priceB = hasDiscountB ? b.pricing.discountPrice : b.pricing.price;

      if (filters.sortBy === "rating_desc") {
        return b.rating - a.rating;
      }

      if (filters.sortBy === "price_low_high") {
        return priceA - priceB;
      }

      if (filters.sortBy === "price_high_low") {
        return priceB - priceA;
      }

      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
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
            const shippingText = product.shipping.freeShipping
              ? `Free shipping · ${product.shipping.estimatedDays} days`
              : `$4.99 shipping · ${product.shipping.estimatedDays} days`;
            const stockText = product.stock.inStock ? `${product.stock.quantity} left` : "Out of stock";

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
                  discountBadge={hasDiscount ? `${product.pricing.discountPercent}% OFF` : "NEW"}
                  storeName={product.brand}
                  title={product.product_name}
                  rating={product.rating}
                  price={formatMoney(hasDiscount ? product.product_discount_price : product.product_price, product.pricing.currency)}
                  oldPrice={hasDiscount ? formatMoney(product.product_price, product.pricing.currency) : undefined}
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
