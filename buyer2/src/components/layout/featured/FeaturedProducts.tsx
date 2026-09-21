import { FeaturedSection } from "@/components/layout/featured/FeaturedSection";
import { getFeaturedProducts } from "@/components/layout/featured/featuredSelection";
import { ProductCard } from "@/features/products/components/ProductCard";
import type { ProductData } from "@/types/product";
import { getProductDetailHref } from "@/utils/detailRoutes";

type FeaturedProductsProps = {
  productsData: ProductData[];
};

const formatMoney = (value: number, currency: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);

export function FeaturedProducts({ productsData }: FeaturedProductsProps) {
  const featuredProducts = getFeaturedProducts(productsData);

  return (
    <FeaturedSection
      title="Featured Products"
      subtitle="Top picks selected from high-converting products across fast-growing categories."
    >
      {featuredProducts.map((product, idx) => {
        const hasDiscount = product.product_discount_price > 0 && product.product_discount_price < product.product_price;
        const shippingText = product.shipping.freeShipping ? `Free shipping · ${product.shipping.estimatedDays} days` : `$4.99 shipping · ${product.shipping.estimatedDays} days`;
        const stockText = product.stock.inStock ? `${product.stock.quantity} left` : "Out of stock";

        return (
          <div key={`${product.product_id}-${idx}`} className="transition-transform duration-200 hover:-translate-y-1">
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
              discountBadge={hasDiscount ? `${product.pricing.discountPercent}% OFF` : undefined}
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
    </FeaturedSection>
  );
}
