"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { ProductActions } from "@/components/product/ProductActions";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductInfo } from "@/components/product/ProductInfo";
import { EntityReviewsSection } from "@/features/reviews/components/EntityReviewsSection";
import { ProductSellerInfo } from "@/components/product/ProductSellerInfo";
import { ProductTabs } from "@/components/product/ProductTabs";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { getDefaultVariantSelection, useProductDetail } from "@/hooks/useProductDetail";
import { buyerApi } from "@/services/api";
import { isAuthenticated, setAuthNotice, setRedirectAfterLogin } from "@/services/auth";
import type { ProductData } from "@/types/product";
import type { ShopData } from "@/types/shop";

type IndividualProductShellProps = {
  selectedProductId: string | null;
  productsData?: ProductData[];
  shopsData?: ShopData[];
  onBackToListing: () => void;
  onSelectProduct?: (product: ProductData) => void;
};

type ProductDetailContentProps = {
  product: ProductData;
  productsData?: ProductData[];
  shopsData?: ShopData[];
  onBackToListing: () => void;
  onSelectProduct?: (product: ProductData) => void;
};

function ProductDetailContent({ product, productsData, shopsData, onBackToListing, onSelectProduct }: ProductDetailContentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const variantGroups = useMemo(() => product.variants ?? [], [product.variants]);
  const defaultVariantSelection = useMemo(() => getDefaultVariantSelection(variantGroups), [variantGroups]);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(defaultVariantSelection);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [isCartBusy, setIsCartBusy] = useState(false);
  const [isBuyNowBusy, setIsBuyNowBusy] = useState(false);
  const [isWishlistBusy, setIsWishlistBusy] = useState(false);

  const selectVariant = useCallback((name: string, option: string) => {
    setSelectedVariants((previous) => ({
      ...previous,
      [name]: option,
    }));
  }, []);

  const {
    galleryImages,
    variantDelta,
    currentPriceLabel,
    originalPriceLabel,
    effectiveDiscountPercent,
    shortDescription,
    specifications,
    features,
    shippingSummary,
    deliveryEstimate,
    returnPolicySummary,
    warrantyInfo,
    relatedProducts,
  } = useProductDetail(product, productsData, selectedVariants);

  const shop = (shopsData ?? []).find((item) => item.shop_id === product.shop_id);
  const effectivePrice = product.product_discount_price > 0 ? product.product_discount_price : product.product_price;

  const ensureAuthenticated = useCallback(() => {
    if (isAuthenticated()) {
      return true;
    }

    const redirectPath = pathname || `/product/${product.product_slug || product.product_id}`;
    setActionError("Please login to continue");
    setAuthNotice("Please login to continue");
    setRedirectAfterLogin(redirectPath);
    router.push(`/login?redirectAfterLogin=${encodeURIComponent(redirectPath)}`);
    return false;
  }, [pathname, product.product_id, product.product_slug, router]);

  const addToCart = useCallback(async () => {
    setActionError("");
    setActionSuccess("");

    if (!ensureAuthenticated()) {
      return false;
    }

    setIsCartBusy(true);
    try {
      await buyerApi.addCartItem({
        item_type: "product",
        item_id: product.product_id,
        title: product.product_name,
        quantity: 1,
        unit_price: effectivePrice,
        currency: product.pricing?.currency || "INR",
        thumbnail: product.product_images?.[0] || product.media?.thumbnail || "",
      });

      setActionSuccess("Added to cart.");
      return true;
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to add item to cart.";
      setActionError(message);
      return false;
    } finally {
      setIsCartBusy(false);
    }
  }, [effectivePrice, ensureAuthenticated, product.product_id, product.product_images, product.product_name, product.media, product.pricing]);

  const handleAddToCart = useCallback(() => {
    void addToCart();
  }, [addToCart]);

  const handleBuyNow = useCallback(() => {
    if (!ensureAuthenticated()) return;

    setIsBuyNowBusy(true);
    // Derive seller ID from product data
    const sellerId = product.seller_id || shop?.seller_id || "";

    const params = new URLSearchParams({
      buyNow: "true",
      productId: product.product_id,
      product_id: product.product_id,
      shopId: product.shop_id,
      shop_id: product.shop_id,
      title: product.product_name,
      product_name: product.product_name,
      thumbnail: product.product_images?.[0] || product.media?.thumbnail || "",
      price: String(effectivePrice),
      product_price: String(effectivePrice),
      currency: product.pricing?.currency || "INR",
      sellerId,
      seller_id: sellerId,
    });

    router.push(`/checkout?${params.toString()}`);
  }, [
    effectivePrice,
    ensureAuthenticated,
    product.media,
    product.pricing,
    product.product_id,
    product.product_images,
    product.product_name,
    product.seller_id,
    product.shop_id,
    router,
    shop?.seller_id,
  ]);

  const handleWishlist = useCallback(() => {
    void (async () => {
      setActionError("");
      setActionSuccess("");

      if (!ensureAuthenticated()) {
        return;
      }

      setIsWishlistBusy(true);
      try {
        await buyerApi.addWishlistItem({
          item_type: "product",
          item_id: product.product_id,
          title: product.product_name,
          thumbnail: product.product_images?.[0] || product.media?.thumbnail,
        });

        setActionSuccess("Added to wishlist.");
      } catch (requestError) {
        const message = requestError instanceof Error ? requestError.message : "Unable to add item to wishlist.";
        setActionError(message);
      } finally {
        setIsWishlistBusy(false);
      }
    })();
  }, [ensureAuthenticated, product.product_id, product.product_images, product.product_name, product.media]);

  const handleContactSeller = useCallback(() => {
    setActionError("");
    setActionSuccess("");

    if (!ensureAuthenticated()) {
      return;
    }

    const receiverId = product.seller_id || shop?.seller_id || "";

    if (!receiverId) {
      setActionError("Seller identity is unavailable for direct chat.");
      return;
    }

    const params = new URLSearchParams({
      receiverId,
      receiver_id: receiverId,
      contextType: "product",
      context_type: "product",
      contextId: product.product_id,
      context_id: product.product_id,
      contextTitle: product.product_name,
      context_title: product.product_name,
      contextSubtitle: `Price ${currentPriceLabel}`,
      contextImage: product.product_images?.[0] || product.media?.thumbnail || "",
      contextUrl: `/product/${product.product_slug || product.product_id}`,
    });

    router.push(`/messages?${params.toString()}`);
  }, [
    currentPriceLabel,
    ensureAuthenticated,
    product.product_id,
    product.product_slug,
    product.product_images,
    product.media?.thumbnail,
    product.product_name,
    product.seller_id,
    router,
    shop?.seller_id,
  ]);

  return (
    <section className="border-y border-slate-200 bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto w-full max-w-[1920px] space-y-4 px-3 py-4 pb-20 sm:px-4 lg:px-5 lg:py-5 lg:pb-7 xl:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToListing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400"
          >
            <i className="fa-solid fa-arrow-left text-xs" />
            Back to Products
          </button>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Product ID: {product.id}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          <div className="md:col-span-1 lg:col-span-2">
            <ProductGallery images={galleryImages} productName={product.product_name} />
          </div>

          <div className="md:col-span-1 lg:col-span-1">
            <ProductInfo
              productName={product.product_name}
              shortDescription={shortDescription}
              rating={product.rating ?? 0}
              reviewsCount={product.reviewsCount ?? 0}
              currentPriceLabel={currentPriceLabel}
              originalPriceLabel={originalPriceLabel}
              discountPercent={effectiveDiscountPercent}
              inStock={product.stock?.inStock ?? ((product.product_stock_quantity ?? 0) > 0)}
              stockQuantity={product.stock?.quantity ?? product.product_stock_quantity ?? 0}
              shippingSummary={shippingSummary}
              deliveryEstimate={deliveryEstimate}
              returnPolicySummary={returnPolicySummary}
            >
              <ProductActions
                inStock={product.stock?.inStock ?? ((product.product_stock_quantity ?? 0) > 0)}
                isCartBusy={isCartBusy}
                isBuyNowBusy={isBuyNowBusy}
                isWishlistBusy={isWishlistBusy}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onContactSeller={handleContactSeller}
                onWishlist={handleWishlist}
              />
            </ProductInfo>
          </div>
        </div>

        <ProductSellerInfo shop={shop} brand={product.brand} />

        <ResponseAlert message={actionError} variant="error" />
        <ResponseAlert message={actionSuccess} variant="success" />

        {variantGroups.length > 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Product Variants</h3>
              {variantDelta > 0 ? <p className="text-xs text-slate-500">Variant adjusted price applied: +{variantDelta.toFixed(2)}</p> : null}
            </div>

            <div className="mt-4 space-y-4">
              {variantGroups.map((group) => (
                <div key={group.name} className="space-y-2">
                  <p className="text-sm font-medium text-slate-800">{group.name}</p>
                  <div className="flex flex-wrap gap-2">
                    {group.options.map((option) => {
                      const isSelected = selectedVariants[group.name] === option;

                      return (
                        <button
                          key={`${group.name}-${option}`}
                          type="button"
                          onClick={() => selectVariant(group.name, option)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${isSelected ? "border-primary bg-primary text-white" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"}`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <ProductTabs description={product.product_description} specifications={specifications} features={features} />

        <EntityReviewsSection
          entityType="product"
          entityId={product.product_id}
          shopId={product.shop_id}
          sellerId={product.seller_id ?? shop?.seller_id ?? ""}
        />

        <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:p-4">
          <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Shipping and Policies</h3>
          <div className="mt-3.5 grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Delivery</p>
              <p className="mt-1 text-sm text-slate-800">{deliveryEstimate}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Shipping Cost</p>
              <p className="mt-1 text-sm text-slate-800">{product.shipping?.freeShipping ? "Free" : "Calculated at checkout"}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Return Policy</p>
              <p className="mt-1 text-sm text-slate-800">{returnPolicySummary}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Warranty</p>
              <p className="mt-1 text-sm text-slate-800">{warrantyInfo}</p>
            </article>
          </div>
        </section>

        {relatedProducts.length > 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:p-4">
            <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Related Products</h3>
            <div className="mt-3.5 grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
              {relatedProducts.map((relatedProduct) => (
                <button
                  key={relatedProduct.product_id}
                  type="button"
                  onClick={() => onSelectProduct?.(relatedProduct)}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2 text-left transition hover:border-slate-300"
                >
                  <div className="relative h-14 w-14 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                    <Image src={relatedProduct.product_images?.[0] || relatedProduct.media?.thumbnail || "/assets/images/placeholder-product.svg"} alt={relatedProduct.product_name || "Product"} fill sizes="56px" className="object-cover" unoptimized loading="lazy" />
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-1 text-sm font-medium text-slate-900">{relatedProduct.product_name}</p>
                    <p className="text-xs text-slate-500">{relatedProduct.brand}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-2.5 backdrop-blur md:hidden">
        <ProductActions
          inStock={product.stock?.inStock ?? ((product.product_stock_quantity ?? 0) > 0)}
          variant="sticky"
          isCartBusy={isCartBusy}
          isBuyNowBusy={isBuyNowBusy}
          isWishlistBusy={isWishlistBusy}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onContactSeller={handleContactSeller}
          onWishlist={handleWishlist}
        />
      </div>
    </section>
  );
}

export function IndividualProductShell({ selectedProductId, productsData, shopsData, onBackToListing, onSelectProduct }: IndividualProductShellProps) {
  const selectedProduct = (productsData ?? []).find((product) => product.product_id === selectedProductId || product.id === selectedProductId) ?? null;

  if (!selectedProduct) {
    return (
      <section className="mx-auto w-full max-w-[1920px] px-3 py-4 sm:px-4 lg:px-5 xl:px-6">
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center lg:p-7">
          <p className="text-sm text-slate-600">Product details are unavailable right now.</p>
          <button
            type="button"
            onClick={onBackToListing}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400"
          >
            <i className="fa-solid fa-arrow-left text-xs" />
            Back to listing
          </button>
        </div>
      </section>
    );
  }

  return (
    <ProductDetailContent
      key={selectedProduct.product_id}
      product={selectedProduct}
      productsData={productsData}
      shopsData={shopsData}
      onBackToListing={onBackToListing}
      onSelectProduct={onSelectProduct}
    />
  );
}

