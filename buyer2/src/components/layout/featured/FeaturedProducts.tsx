import { memo, useMemo } from "react";

import { FeaturedSection } from "@/components/layout/featured/FeaturedSection";
import { getFeaturedProducts } from "@/components/layout/featured/featuredSelection";
import { ProductCard } from "@/features/products/components/ProductCard";
import type { ProductData } from "@/types/product";
import { getProductDetailHref } from "@/utils/detailRoutes";
import { formatMoney } from "@/utils/formatters";

export interface FeaturedProductsProps {
  productsData: ProductData[];
}

export const FeaturedProducts = memo(function FeaturedProducts({ productsData }: FeaturedProductsProps) {
  const featuredProducts = useMemo(() => getFeaturedProducts(productsData), [productsData]);

  return (
    <FeaturedSection
      title="Featured Products"
      subtitle="Top picks selected from high-converting products across fast-growing marketplace categories."
      badgeLabel="Top Products"
    >
      {featuredProducts.map((product, idx) => {
        const hasDiscount =
          product.product_discount_price > 0 && product.product_discount_price < product.product_price;
        const shippingDays = product.shipping?.estimatedDays || "3-5";
        const shippingText = product.shipping?.freeShipping
          ? `Free shipping · ${shippingDays} days`
          : `Standard shipping · ${shippingDays} days`;
        const stockQuantity = product.stock?.quantity ?? product.product_stock_quantity ?? 0;
        const stockText =
          (product.stock?.inStock ?? stockQuantity > 0) ? `${stockQuantity} in stock` : "Out of stock";
        const discountPercent =
          product.pricing?.discountPercent ??
          (hasDiscount && product.product_price > 0
            ? Math.round(((product.product_price - product.product_discount_price) / product.product_price) * 100)
            : 0);

        return (
          <div
            key={`featured-prod-${product.product_id}-${idx}`}
            className="h-full w-full transition-transform duration-200 hover:-translate-y-1"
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
              discountBadge={hasDiscount && discountPercent > 0 ? `${discountPercent}% OFF` : undefined}
              storeName={product.brand || product.shop_name}
              title={product.product_name || product.name}
              rating={product.rating ?? 0}
              reviewsCount={product.reviewsCount ?? 0}
              soldCount={product.soldCount ?? 0}
              price={formatMoney(
                hasDiscount ? product.product_discount_price : product.product_price,
                product.pricing?.currency || "INR",
              )}
              oldPrice={hasDiscount ? formatMoney(product.product_price, product.pricing?.currency || "INR") : undefined}
              shippingText={shippingText}
              stockText={stockText}
              actionLabel="View Product"
              fluidLayout
            />
          </div>
        );
      })}
    </FeaturedSection>
  );
});

export default FeaturedProducts;
