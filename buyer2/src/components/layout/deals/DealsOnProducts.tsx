"use client";

import { memo, useMemo, useState } from "react";

import type { DealsFilterState } from "@/components/layout/deals/dealsFilterTypes";
import { Pagination } from "@/components/shared/Pagination";
import { PRODUCT_CARD_GRID_CLASS } from "@/constants/cardLayout";
import { ProductCard } from "@/features/products/components/ProductCard";
import type { ProductData } from "@/types/product";
import { getProductDetailHref } from "@/utils/detailRoutes";
import { formatMoney } from "@/utils/formatters";
import { AppIcon } from "@/components/ui/AppIcon";
import { normalizeTaxonomyValues } from "@/utils/taxonomy";

export interface DealsOnProductsProps {
  productsData: ProductData[];
  filters: DealsFilterState;
  onResetFilters?: () => void;
}

const DEAL_DISCOUNT_THRESHOLD = 40;
const DEALS_PAGE_SIZE = 20;

export const DealsOnProducts = memo(function DealsOnProducts({ productsData, filters, onResetFilters }: DealsOnProductsProps) {
  const filterKey = JSON.stringify(filters);
  const [pagination, setPagination] = useState({ key: filterKey, page: 1 });
  const dealProducts = useMemo(() => {
    const minDiscount = Math.max(DEAL_DISCOUNT_THRESHOLD, filters.minDiscount);
    const searchQuery = filters.searchQuery.trim().toLowerCase();

    const filtered = productsData.filter((product) => {
      const discountPercent =
        product.pricing?.discountPercent ??
        (product.product_price && product.product_discount_price
          ? Math.round(((product.product_price - product.product_discount_price) / product.product_price) * 100)
          : 0);

      if (discountPercent < minDiscount) {
        return false;
      }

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
        const haystack = `${product.product_name || product.name || ""} ${product.brand || ""} ${normalizeTaxonomyValues(product.categories).join(" ")} ${normalizeTaxonomyValues(product.subcategories).join(" ")} ${product.product_description || product.description || ""} ${(product.tags || []).join(" ")}`.toLowerCase();

        if (!haystack.includes(searchQuery)) {
          return false;
        }
      }

      return true;
    });

    return filtered.sort((a, b) => {
      const discountA =
        a.pricing?.discountPercent ??
        (a.product_price && a.product_discount_price
          ? Math.round(((a.product_price - a.product_discount_price) / a.product_price) * 100)
          : 0);
      const discountB =
        b.pricing?.discountPercent ??
        (b.product_price && b.product_discount_price
          ? Math.round(((b.product_price - b.product_discount_price) / b.product_price) * 100)
          : 0);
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

      return discountB - discountA;
    });
  }, [productsData, filters]);

  const totalPages = Math.max(1, Math.ceil(dealProducts.length / DEALS_PAGE_SIZE));
  const currentPage = Math.min(pagination.key === filterKey ? pagination.page : 1, totalPages);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <p className="text-xs sm:text-sm font-medium text-slate-600">
          Showing product deals with <span className="font-bold text-slate-900">{filters.minDiscount}%+ off</span>
        </p>
        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          {dealProducts.length} {dealProducts.length === 1 ? "offer" : "offers"}
        </span>
      </div>

      {dealProducts.length === 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 sm:p-12 text-center"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
            <AppIcon name="tag" className="text-lg" aria-hidden="true" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">No Product Deals Match Your Criteria</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs sm:text-sm text-slate-500">
            Try lowering the minimum discount threshold or clearing your active search filter.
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
            {dealProducts
              .slice((currentPage - 1) * DEALS_PAGE_SIZE, currentPage * DEALS_PAGE_SIZE)
              .map((product, index) => {
            const hasDiscount =
              product.product_discount_price > 0 && product.product_discount_price < product.product_price;
            const discountPercent =
              product.pricing?.discountPercent ??
              (hasDiscount && product.product_price > 0
                ? Math.round(((product.product_price - product.product_discount_price) / product.product_price) * 100)
                : 0);
            const discountedPrice = hasDiscount
              ? product.product_discount_price
              : product.product_price * (1 - discountPercent / 100);
            const shippingDays = product.shipping?.estimatedDays || "3-5";
            const shippingText = product.shipping?.freeShipping
              ? `Free shipping · ${shippingDays} days`
              : `Standard shipping · ${shippingDays} days`;
            const stockQuantity = product.stock?.quantity ?? product.product_stock_quantity ?? 0;
            const stockText =
              (product.stock?.inStock ?? stockQuantity > 0) ? `${stockQuantity} in stock` : "Out of stock";
            const currency = product.pricing?.currency || "INR";

            return (
              <div
                key={`deal-product-${product.product_id}`}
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
                  discountBadge={discountPercent > 0 ? `${discountPercent}% OFF` : undefined}
                  storeName={product.brand}
                  title={product.product_name}
                  rating={product.rating ?? 0}
                  reviewsCount={product.reviewsCount ?? 0}
                  soldCount={product.soldCount ?? 0}
                  price={formatMoney(discountedPrice, currency)}
                  oldPrice={formatMoney(product.product_price, currency)}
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
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={(page) => setPagination({ key: filterKey, page })}
            className="mt-4"
          />
        </>
      )}
    </section>
  );
});

export default DealsOnProducts;
