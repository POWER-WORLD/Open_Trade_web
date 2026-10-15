import { useMemo } from "react";

import type { DealsFilterState } from "@/components/layout/deals/dealsFilterTypes";
import { PRODUCT_CARD_GRID_CLASS } from "@/constants/cardLayout";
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
    const search_query = filters.searchQuery.trim().toLowerCase();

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

      if (search_query) {
        const haystack = `${product.product_name} ${product.brand} ${product.category} ${product.subCategory} ${product.product_description} ${product.tags.join(" ")}`.toLowerCase();

        if (!haystack.includes(search_query)) {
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
        <div className={`grid ${PRODUCT_CARD_GRID_CLASS}`}>
          {dealProducts.map((product) => {
            const hasDiscount = product.product_discount_price > 0 && product.product_discount_price < product.product_price;
            const discountPercent = product.pricing.discountPercent ?? 0;
            const discountedPrice = hasDiscount
              ? product.product_discount_price
              : product.product_price * (1 - discountPercent / 100);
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
                  discountBadge={`${discountPercent}% OFF`}
                  storeName={product.brand}
                  title={product.product_name}
                  rating={product.rating}
                  price={formatMoney(discountedPrice, product.pricing.currency)}
                  oldPrice={formatMoney(product.product_price, product.pricing.currency)}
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
