"use client";

import { memo, useMemo, useState } from "react";

import type { NewFilterState } from "@/components/layout/new/newFilterTypes";
import { Pagination } from "@/components/shared/Pagination";
import { PRODUCT_CARD_GRID_CLASS } from "@/constants/cardLayout";
import { ProductCard } from "@/features/products/components/ProductCard";
import type { ProductData } from "@/types/product";
import { getProductDetailHref } from "@/utils/detailRoutes";
import { formatMoney } from "@/utils/formatters";
import { AppIcon } from "@/components/ui/AppIcon";

export interface NewProductsProps {
  productsData: ProductData[];
  filters: NewFilterState;
  onResetFilters?: () => void;
}

const NEW_ITEMS_WINDOW_MS = 30 * 24 * 60 * 60 * 1000; // 30-day window for robust discovery
const NEW_PAGE_SIZE = 20;

const isRecentlyAdded = (createdAt: string | undefined, isNew?: boolean) => {
  if (isNew) {
    return true;
  }
  if (!createdAt) {
    return false;
  }
  const createdMs = new Date(createdAt).getTime();
  if (Number.isNaN(createdMs)) {
    return false;
  }
  const delta = Math.abs(Date.now() - createdMs);
  return delta <= NEW_ITEMS_WINDOW_MS;
};

export const NewProducts = memo(function NewProducts({ productsData, filters, onResetFilters }: NewProductsProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const newProducts = useMemo(() => {
    const searchQuery = filters.searchQuery.trim().toLowerCase();

    // First filter by recent window
    let candidateList = productsData.filter((product) =>
      isRecentlyAdded(product.createdAt, (product as ProductData & { isNew?: boolean }).isNew),
    );

    // Graceful fallback to all products if data set has older dates
    if (candidateList.length === 0) {
      candidateList = [...productsData];
    }

    const filtered = candidateList.filter((product) => {
      if (filters.minRating > 0 && (product.rating ?? 0) < filters.minRating) {
        return false;
      }

      const inStock =
        product.stock?.inStock ??
        (product.product_stock_quantity !== undefined ? product.product_stock_quantity > 0 : true);
      if (filters.showAvailableOnly && !inStock) {
        return false;
      }

      if (searchQuery) {
        const haystack = `${product.product_name || product.name || ""} ${product.brand || ""} ${product.category || ""} ${product.subCategory || ""} ${product.product_description || product.description || ""} ${(product.tags || []).join(" ")}`.toLowerCase();

        if (!haystack.includes(searchQuery)) {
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

      // Default: newest first
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      return timeB - timeA;
    });
  }, [productsData, filters]);

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="space-y-0.5">
          <h2 className="text-lg sm:text-xl font-black text-slate-900">Newly Added Products</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Fresh inventory and newly onboarded products across all categories.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          {newProducts.length} {newProducts.length === 1 ? "product" : "products"}
        </span>
      </header>

      {newProducts.length === 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 sm:p-12 text-center"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
            <AppIcon name="sparkles" className="text-lg" aria-hidden="true" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">No New Products Found</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs sm:text-sm text-slate-500">
            We couldn&apos;t find any new products matching your active filters.
          </p>
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <AppIcon name="rotate-left" className="text-[11px]" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div className={`grid ${PRODUCT_CARD_GRID_CLASS} items-stretch [&>*]:min-w-0 [&>*]:w-full [&>*]:h-full [&>*]:flex [&>*]:flex-col`}>
            {newProducts
              .slice((Math.min(currentPage, Math.max(1, Math.ceil(newProducts.length / NEW_PAGE_SIZE))) - 1) * NEW_PAGE_SIZE, Math.min(currentPage, Math.max(1, Math.ceil(newProducts.length / NEW_PAGE_SIZE))) * NEW_PAGE_SIZE)
              .map((product, index) => {
            const hasDiscount =
              product.product_discount_price > 0 && product.product_discount_price < product.product_price;
            const discountPercent =
              product.pricing?.discountPercent ??
              (hasDiscount && product.product_price > 0
                ? Math.round(((product.product_price - product.product_discount_price) / product.product_price) * 100)
                : 0);
            const shippingDays = product.shipping?.estimatedDays || "3-5";
            const shippingText = product.shipping?.freeShipping
              ? `Free shipping · ${shippingDays} days`
              : `$4.99 shipping · ${shippingDays} days`;
            const stockQuantity = product.stock?.quantity ?? product.product_stock_quantity ?? 0;
            const stockText =
              (product.stock?.inStock ?? stockQuantity > 0) ? `${stockQuantity} in stock` : "Out of stock";
            const currency = product.pricing?.currency || "INR";

            return (
              <div
                key={`new-product-${product.product_id}`}
                className="h-full w-full animate-fadeInUp transition-transform duration-200 hover:-translate-y-1"
                style={{
                  animationDelay: `${Math.min(index * 30, 300)}ms`,
                  animationFillMode: "both",
                }}
              >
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
                  rating={product.rating ?? 0}
                  reviewsCount={product.reviewsCount ?? 0}
                  soldCount={product.soldCount ?? 0}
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
          <Pagination
            currentPage={Math.min(currentPage, Math.max(1, Math.ceil(newProducts.length / NEW_PAGE_SIZE)))}
            totalPages={Math.max(1, Math.ceil(newProducts.length / NEW_PAGE_SIZE))}
            onPageChange={setCurrentPage}
            className="mt-4"
          />
        </>
      )}
    </section>
  );
});

export default NewProducts;
