"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { memo, useCallback, useMemo, useState } from "react";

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
import { shouldUnoptimizeImage } from "@/utils/imageSource";
import { AppIcon } from "@/components/ui/AppIcon";

type IndividualProductShellProps = {
  selected_product_id: string | null;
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

const ProductDetailContent = memo(function ProductDetailContent({
  product,
  productsData,
  shopsData,
  onBackToListing,
  onSelectProduct,
}: ProductDetailContentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const variantGroups = useMemo(() => product.variants ?? [], [product.variants]);
  const defaultVariantSelection = useMemo(() => getDefaultVariantSelection(variantGroups), [variantGroups]);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(defaultVariantSelection);
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [isCartBusy, setIsCartBusy] = useState(false);
  const [isBuyNowBusy, setIsBuyNowBusy] = useState(false);
  const [isWishlistBusy, setIsWishlistBusy] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);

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

  const shop = (shopsData ?? []).find((item) => {
    const sId = String(item.shop_id || item.id || "").toLowerCase();
    const pId = String(product.shop_id || "").toLowerCase();
    const matchesShop = Boolean(sId && pId && sId === pId);
    const matchesSeller = Boolean(item.seller_id && product.seller_id && String(item.seller_id).toLowerCase() === String(product.seller_id).toLowerCase());
    return matchesShop || matchesSeller;
  });
  const baseEffectivePrice = product.product_discount_price > 0 ? product.product_discount_price : product.product_price;
  const effectivePrice = baseEffectivePrice + (variantDelta > 0 ? variantDelta : 0);
  const availableStock = product.stock?.quantity ?? product.product_stock_quantity ?? 0;
  const inStock = product.stock?.inStock ?? (availableStock > 0);

  const ensureAuthenticated = useCallback(() => {
    if (isAuthenticated()) {
      return true;
    }

    const redirectPath = pathname || `/product/${product.product_slug || product.product_id}`;
    setActionError("Please sign in to proceed with this purchase.");
    setAuthNotice("Please sign in to continue");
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
        quantity: selectedQuantity,
        unit_price: effectivePrice,
        currency: product.pricing?.currency || "INR",
        thumbnail: product.product_images?.[0] || product.media?.thumbnail || "",
      });

      setActionSuccess(`Added ${selectedQuantity} ${selectedQuantity === 1 ? "item" : "items"} to your cart.`);
      return true;
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to add item to cart.";
      setActionError(message);
      return false;
    } finally {
      setIsCartBusy(false);
    }
  }, [
    effectivePrice,
    ensureAuthenticated,
    product.media,
    product.pricing,
    product.product_id,
    product.product_images,
    product.product_name,
    selectedQuantity,
  ]);

  const handleAddToCart = useCallback(() => {
    void addToCart();
  }, [addToCart]);

  const handleBuyNow = useCallback(() => {
    if (!ensureAuthenticated()) return;

    setIsBuyNowBusy(true);
    const seller_id = product.seller_id ?? shop?.seller_id ?? "";

    const params = new URLSearchParams({
      buy_now: "true",
      buyNow: "true",
      product_id: product.product_id,
      shop_id: product.shop_id,
      product_name: product.product_name,
      title: product.product_name,
      thumbnail: product.product_images?.[0] || product.media?.thumbnail || "",
      product_price: String(effectivePrice),
      price: String(effectivePrice),
      quantity: String(selectedQuantity),
      currency: product.pricing?.currency || "INR",
      seller_id,
    });

    // Append selected variants if any
    Object.entries(selectedVariants).forEach(([k, v]) => {
      params.append(`variant_${k}`, v);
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
    selectedQuantity,
    selectedVariants,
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

        setIsWishlisted((prev) => !prev);
        setActionSuccess("Added to your wishlist.");
      } catch (requestError) {
        const message = requestError instanceof Error ? requestError.message : "Unable to update wishlist.";
        setActionError(message);
      } finally {
        setIsWishlistBusy(false);
      }
    })();
  }, [ensureAuthenticated, product.media, product.product_id, product.product_images, product.product_name]);

  const handleContactSeller = useCallback(() => {
    setActionError("");
    setActionSuccess("");

    if (!ensureAuthenticated()) {
      return;
    }

    const receiverId = product.seller_id ?? shop?.seller_id ?? "";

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
    product.media?.thumbnail,
    product.product_id,
    product.product_images,
    product.product_name,
    product.product_slug,
    product.seller_id,
    router,
    shop?.seller_id,
  ]);

  return (
    <section className="min-h-screen border-y border-slate-200 bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <div className="mx-auto w-full max-w-[1920px] px-3 py-4 sm:px-4 sm:py-6 lg:px-6 xl:px-8 pb-28 sm:pb-32 lg:pb-12 space-y-6">
        
        {/* Top Breadcrumb & Back Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToListing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <AppIcon name="arrow-left" className="text-[11px]" />
            <span>Back to Products</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              SKU: {product.id}
            </span>
          </div>
        </div>

        {/* Global Notifications */}
        {actionError && <ResponseAlert message={actionError} variant="error" />}
        {actionSuccess && <ResponseAlert message={actionSuccess} variant="success" />}

        {/* ── Desktop 2-Column Responsive Layout ── */}
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8 lg:items-start">
          
          {/* Left Column: Sticky Media Gallery on Desktop */}
          <div className="lg:col-span-7 xl:col-span-7 lg:sticky lg:top-24 space-y-5">
            <ProductGallery images={galleryImages} productName={product.product_name} />

            {/* Trust and Authenticity Guarantee Box */}
            <div className="hidden lg:grid grid-cols-3 gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 text-center shadow-xs">
              <div className="flex flex-col items-center gap-1">
                <AppIcon name="shield-halved" className="text-primary text-base" />
                <span className="text-[11px] font-bold text-slate-900">100% Genuine</span>
                <span className="text-[10px] text-slate-500">Direct from merchant</span>
              </div>
              <div className="flex flex-col items-center gap-1 border-x border-slate-100">
                <AppIcon name="lock" className="text-emerald-600 text-base" />
                <span className="text-[11px] font-bold text-slate-900">Secure Checkout</span>
                <span className="text-[10px] text-slate-500">256-bit encrypted</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <AppIcon name="arrows-rotate" className="text-blue-600 text-base" />
                <span className="text-[11px] font-bold text-slate-900">Easy Returns</span>
                <span className="text-[10px] text-slate-500">Hassle-free process</span>
              </div>
            </div>
          </div>

          {/* Right Column: Scrollable Content & Purchase Summary */}
          <div className="lg:col-span-5 xl:col-span-5 space-y-5">
            
            {/* Primary Product Info Card */}
            <ProductInfo
              productName={product.product_name}
              shortDescription={shortDescription}
              rating={product.rating ?? 0}
              reviewsCount={product.reviewsCount ?? 0}
              currentPriceLabel={currentPriceLabel}
              originalPriceLabel={originalPriceLabel}
              discountPercent={effectiveDiscountPercent}
              inStock={inStock}
              stockQuantity={availableStock}
              shippingSummary={shippingSummary}
              deliveryEstimate={deliveryEstimate}
              returnPolicySummary={returnPolicySummary}
              brand={product.brand}
              category={product.product_category_id}
            >
              {/* Product Variants Selector (integrated directly before CTAs) */}
              {variantGroups.length > 0 && (
                <div className="space-y-3 rounded-xl border border-slate-200/90 bg-slate-50/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Options & Variants
                    </span>
                    {variantDelta > 0 && (
                      <span className="text-xs font-semibold text-emerald-700">
                        Adjusted price (+{variantDelta.toFixed(2)})
                      </span>
                    )}
                  </div>

                  <div className="space-y-3">
                    {variantGroups.map((group) => (
                      <div key={group.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">{group.name}</span>
                          <span className="text-slate-500 font-medium">
                            {selectedVariants[group.name] ?? "None"}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {group.options.map((option) => {
                            const isSelected = selectedVariants[group.name] === option;
                            return (
                              <button
                                key={`${group.name}-${option}`}
                                type="button"
                                onClick={() => selectVariant(group.name, option)}
                                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                                  isSelected
                                    ? "border-primary bg-primary text-white shadow-xs"
                                    : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50"
                                }`}
                              >
                                {option}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Purchase Actions (Quantity Stepper, Add to Cart, Buy Now, Wishlist) */}
              <ProductActions
                inStock={inStock}
                quantity={selectedQuantity}
                maxQuantity={availableStock > 0 ? availableStock : 99}
                onQuantityChange={setSelectedQuantity}
                isCartBusy={isCartBusy}
                isBuyNowBusy={isBuyNowBusy}
                isWishlistBusy={isWishlistBusy}
                isWishlisted={isWishlisted}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onContactSeller={handleContactSeller}
                onWishlist={handleWishlist}
              />
            </ProductInfo>

            {/* Merchant Details Card */}
            <ProductSellerInfo shop={shop} brand={product.brand} />
          </div>
        </div>

        {/* ── Lower Full-Width Detailed Sections ── */}
        <div className="space-y-6 pt-4">
          
          {/* Accessible WAI-ARIA Tabs: Description, Specifications, Features */}
          <ProductTabs
            description={product.product_description}
            specifications={specifications}
            features={features}
          />

          {/* Customer Reviews & Feedback */}
          <div id="product-reviews" className="scroll-mt-24">
            <EntityReviewsSection
              entityType="product"
              entityId={product.product_id}
              shop_id={product.shop_id}
              seller_id={product.seller_id ?? shop?.seller_id ?? ""}
            />
          </div>

          {/* Detailed Shipping, Delivery, and Policies */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h3 className="text-base font-bold text-slate-900 sm:text-lg">
              Shipping & Store Policies
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <article className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Estimated Delivery</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{deliveryEstimate}</p>
              </article>
              <article className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Shipping Rates</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {product.shipping?.freeShipping ? "Free Standard Shipping" : "Calculated at checkout"}
                </p>
              </article>
              <article className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Return Window</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{returnPolicySummary}</p>
              </article>
              <article className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Warranty Coverage</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{warrantyInfo}</p>
              </article>
            </div>
          </section>

          {/* Related / Recommended Products */}
          {relatedProducts.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 sm:text-lg">Similar Products</h3>
                  <p className="text-xs text-slate-500">Customers who viewed this item also considered</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {relatedProducts.map((relatedProduct) => (
                  <button
                    key={relatedProduct.product_id}
                    type="button"
                    onClick={() => onSelectProduct?.(relatedProduct)}
                    className="group flex flex-col rounded-xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-primary hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-slate-100">
                      <Image
                        src={relatedProduct.product_images?.[0] || relatedProduct.media?.thumbnail || "/images/placeholder-product.svg"}
                        alt={relatedProduct.product_name || "Related product"}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                        className="object-cover transition-transform duration-200 group-hover:scale-105"
                        unoptimized={shouldUnoptimizeImage(relatedProduct.product_images?.[0] || relatedProduct.media?.thumbnail || "/images/placeholder-product.svg")}
                        loading="lazy"
                      />
                    </div>
                    <div className="mt-2 min-w-0">
                      <p className="line-clamp-2 text-xs font-bold text-slate-900 group-hover:text-primary">
                        {relatedProduct.product_name}
                      </p>
                      <p className="mt-1 text-xs font-extrabold text-slate-800">
                        {relatedProduct.product_discount_price > 0
                          ? `₹${relatedProduct.product_discount_price}`
                          : `₹${relatedProduct.product_price}`}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* ── Mobile Sticky Bottom Action Bar ── */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-3 py-2.5 backdrop-blur-md shadow-xl md:hidden pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <ProductActions
          inStock={inStock}
          variant="sticky"
          priceSnippet={currentPriceLabel}
          isCartBusy={isCartBusy}
          isBuyNowBusy={isBuyNowBusy}
          isWishlistBusy={isWishlistBusy}
          isWishlisted={isWishlisted}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onContactSeller={handleContactSeller}
          onWishlist={handleWishlist}
        />
      </div>
    </section>
  );
});

export const IndividualProductShell = memo(function IndividualProductShell({
  selected_product_id,
  productsData,
  shopsData,
  onBackToListing,
  onSelectProduct,
}: IndividualProductShellProps) {
  const selectedProduct =
    (productsData ?? []).find(
      (product) => product.product_id === selected_product_id || product.id === selected_product_id
    ) ?? null;

  if (!selectedProduct) {
    return (
      <section className="mx-auto w-full max-w-[1920px] px-3 py-8 sm:px-4 lg:px-6">
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <AppIcon name="box-open" className="text-2xl" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">Product Unavailable</h2>
          <p className="mt-1 text-sm text-slate-600">The product you are looking for is currently unavailable or has been removed.</p>
          <button
            type="button"
            onClick={onBackToListing}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
          >
            <AppIcon name="arrow-left" className="text-[11px]" />
            Return to Products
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
});
