import { useMemo } from "react";

import type { DealsFilterState } from "@/components/layout/deals/dealsFilterTypes";
import { DENSE_CARD_GRID_CLASS } from "@/constants/cardLayout";
import { ProductCard } from "@/features/products/components/ProductCard";
import type { ProductData } from "@/types/product";
import { getProductDetailHref } from "@/utils/detailRoutes";

type DealsOnProductsProps = {
  productsData: ProductData[];
  filters: DealsFilterState;
};

const DEAL_DISCOUNT_THRESHOLD = 40;

const formatMoney = (value: number, currency: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);

export function DealsOnProducts({ productsData, filters }: DealsOnProductsProps) {
  const dealProducts = useMemo(() => {
    const minDiscount = Math.max(DEAL_DISCOUNT_THRESHOLD, filters.minDiscount);
    const normalizedQuery = filters.searchQuery.trim().toLowerCase();

    const filtered = productsData.filter((product) => {
      const discountPercent = product.pricing.discountPercent ?? 0;

      if (discountPercent < minDiscount) {
        return false;
      }

      if (filters.minRating > 0 && product.rating < filters.minRating) {
        return false;
      }

      if (filters.showAvailableOnly && !product.stock.inStock) {
        return false;
      }

      if (normalizedQuery) {
        const haystack = `${product.name} ${product.brand} ${product.category} ${product.subCategory} ${product.description} ${product.tags.join(" ")}`.toLowerCase();

        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }

      return true;
    });

    return filtered.sort((a, b) => {
      const discountA = a.pricing.discountPercent ?? 0;
      const discountB = b.pricing.discountPercent ?? 0;
      const hasDiscountA = a.pricing.discountPrice < a.pricing.price;
      const hasDiscountB = b.pricing.discountPrice < b.pricing.price;
      const priceA = hasDiscountA ? a.pricing.discountPrice : a.pricing.price * (1 - discountA / 100);
      const priceB = hasDiscountB ? b.pricing.discountPrice : b.pricing.price * (1 - discountB / 100);

      if (filters.sortBy === "rating_desc") {
        return b.rating - a.rating;
      }

      if (filters.sortBy === "price_low_high") {
        return priceA - priceB;
      }

      if (filters.sortBy === "price_high_low") {
        return priceB - priceA;
      }

      return discountB - discountA;
    });
  }, [productsData, filters]);

  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Hot Deals on Products</h2>
        <p className="text-sm text-slate-600 sm:text-base">High-discount products at 40% off or more.</p>
      </header>

      {dealProducts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">No deals available right now.</div>
      ) : (
        <div className={DENSE_CARD_GRID_CLASS}>
          {dealProducts.map((product) => {
            const hasDiscount = product.pricing.discountPrice > 0 && product.pricing.discountPrice < product.pricing.price;
            const discountPercent = product.pricing.discountPercent ?? 0;
            const discountedPrice = hasDiscount
              ? product.pricing.discountPrice
              : product.pricing.price * (1 - discountPercent / 100);
            const shippingText = product.shipping.freeShipping
              ? `Free shipping · ${product.shipping.estimatedDays} days`
              : `$4.99 shipping · ${product.shipping.estimatedDays} days`;
            const stockText = product.stock.inStock ? `${product.stock.quantity} left` : "Out of stock";

            return (
              <div key={product.id} className="transition-transform duration-200 hover:-translate-y-0.5">
                <ProductCard
                  href={getProductDetailHref(product.id)}
                  image={product.media.thumbnail}
                  discountBadge={`${discountPercent}% OFF`}
                  storeName={product.brand}
                  title={product.name}
                  rating={product.rating}
                  price={formatMoney(discountedPrice, product.pricing.currency)}
                  oldPrice={formatMoney(product.pricing.price, product.pricing.currency)}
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
