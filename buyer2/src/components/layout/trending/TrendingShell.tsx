"use client";

import type { ReactNode } from "react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { ProductCard } from "@/features/products/components/ProductCard";
import { ServiceProvidersCard } from "@/features/providers/components/ServiceProvidersCard";
import { ServicesCard } from "@/features/services/components/ServicesCard";
import { ShopCard } from "@/features/shop/components/ShopCard";
import type { ProductData } from "@/lib/productData";
import type { ServiceData } from "@/lib/serviceData";
import { useMarketplaceCategories, type MarketplaceSection } from "@/store/marketplaceCategoriesContext";
import type { ServiceProviderData } from "@/types/provider";
import type { ShopData } from "@/types/shop";
import { normalizeTaxonomyValues } from "@/utils/taxonomy";
import {
  TRENDING_SHELL_MAX_WIDTH_CLASS,
  getProductCardColumnCount,
  getProviderCardColumnCount,
  getServiceCardColumnCount,
  getShopCardColumnCount,
} from "@/constants/cardLayout";
import { getProductDetailHref, getProviderDetailHref, getServiceDetailHref, getShopDetailHref, getShopProductDetailHref } from "@/utils/detailRoutes";
import { formatMoney } from "@/utils/formatters";
import {
  buildProviderCatalogIndex,
  getServicesForProvider,
  resolveProviderHybridStatus,
} from "@/utils/providerCatalogIndexing";
import type { ProviderCatalogIndex } from "@/utils/providerCatalogIndexing";
import { AppIcon } from "@/components/ui/AppIcon";

type TrendingShellProps = {
  children?: ReactNode;
  shopsData?: ShopData[];
  productsData?: ProductData[];
  servicesData?: ServiceData[];
  providersData?: ServiceProviderData[];
};

const AUTO_ROTATE_MS = 4500;
const MANUAL_PAUSE_MS = 4500;
const TRANSITION_MS = 450;
const MAX_TRENDING_ITEMS = 10;
const DETAIL_TRENDING_ITEMS = 5;
const logoBgPalette = ["bg-amber-500", "bg-emerald-600", "bg-rose-600", "bg-amber-600", "bg-cyan-600", "bg-orange-500"];
type TrendingSection = MarketplaceSection;
type TrendingItem = ShopData | ProductData | ServiceData | ServiceProviderData;
type TrendingHandlers = {
  onVisitShop?: (shop: ShopData) => void;
  onViewProvider?: (provider: ServiceProviderData) => void;
  onViewProduct?: (product: ProductData) => void;
  onViewService?: (service: ServiceData) => void;
  getProductHref?: (product: ProductData) => string;
  getProductLogoImage?: (product: ProductData) => string | undefined;
  getProductShopData?: (product: ProductData) => ShopData | undefined;
  getServiceProviderName?: (service: ServiceData) => string;
  getServiceProviderAvatarImage?: (service: ServiceData) => string | undefined;
  getProviderVerification?: (provider: ServiceProviderData) => { isVerified?: boolean; verificationLevel?: string };
  preventProductNavigation?: boolean;
  preventServiceNavigation?: boolean;
  servicesData?: ServiceData[];
  shopsData?: ShopData[];
  productsData?: ProductData[];
  catalogIndex?: ProviderCatalogIndex;
};

const getVisibleCardCount = (section?: TrendingSection, containerWidth?: number) => {
  if (typeof window === "undefined") {
    return 3;
  }

  const width = containerWidth && containerWidth > 0 ? containerWidth : window.innerWidth;
  const maxColsForMinCardWidth = Math.max(1, Math.floor(width / 312));

  const layoutCols =
    section === "products"
      ? getProductCardColumnCount(width)
      : section === "services"
      ? getServiceCardColumnCount(width)
      : section === "providers"
      ? getProviderCardColumnCount(width)
      : getShopCardColumnCount(width);

  return Math.min(layoutCols, maxColsForMinCardWidth);
};

function renderTrendingCard(section: TrendingSection, item: TrendingItem, idx: number, handlers: TrendingHandlers) {
  if (section === "shops") {
    const shop = item as ShopData;

    return (
      <ShopCard
        shop_id={shop.shop_id}
        seller_id={shop.seller_id}
        shop_name={shop.shop_name}
        shop_slug={shop.shop_slug}
        shop_logo_url={shop.shop_logo_url}
        shop_banner_url={shop.shop_banner_url}
        shop_description={shop.shop_description}
        slug={shop.shop_slug || shop.shop_id}
        bannerImage={shop.shop_banner_url || shop.media?.bannerImage}
        logoImage={shop.shop_logo_url || shop.media?.logoImage}
        logoBg={logoBgPalette[idx % logoBgPalette.length]}
        logoText={shop.shop_name.slice(0, 2).toUpperCase()}
        name={shop.shop_name}
        description={shop.shop_description || shop.description}
        tagline={shop.tagline}
        status={shop.status}
        rating={shop.rating ?? 0}
        reviewsCount={shop.reviewsCount ?? 0}
        productsCount={
          handlers.catalogIndex?.productCountByShopOrSeller.get(shop.shop_id) ??
          (shop.seller_id ? handlers.catalogIndex?.productCountByShopOrSeller.get(`seller:${shop.seller_id}`) : undefined) ??
          shop.stats?.productsCount ??
          0
        }
        followersCount={shop.followersCount ?? 0}
        seller_full_name={shop.seller_full_name || shop.seller?.name || shop.seller?.fullName || shop.ownerName}
        sellerRole={shop.seller?.role || "Individual Seller"}
        categories={shop.categories}
        subcategories={shop.subcategories}
        shop_address={shop.shop_address || shop.contact?.address}
        shop_city={shop.shop_city || shop.contact?.city}
        shop_state={shop.shop_state || shop.contact?.state}
        shop_country={shop.shop_country || shop.contact?.country}
        shop_pin_code={shop.shop_pin_code}
        space_name={shop.shop_name}
        years_on_platform={shop.stats?.yearsInBusiness}
        distance={shop.distance}
        tags={shop.tags}
        isVerified={shop.isVerified}
        verificationLevel={shop.verificationLevel}
        onVisitShop={() => handlers.onVisitShop?.(shop)}
        actionLabel="Visit Shop"
      />
    );
  }

  if (section === "products") {
    const product = item as ProductData;
    const hasDiscount = product.product_discount_price > 0 && product.product_discount_price < product.product_price;
    const discountPercent = product.pricing?.discountPercent ?? (hasDiscount && product.product_price > 0 ? Math.round(((product.product_price - product.product_discount_price) / product.product_price) * 100) : 0);
    const productHref = handlers.getProductHref ? handlers.getProductHref(product) : getProductDetailHref(product.product_slug || product.product_id);
    const productShop = handlers.getProductShopData?.(product);
    const shippingDays = product.shipping?.estimatedDays || "3-5";
    const shippingText = product.shipping?.freeShipping
      ? `Free shipping · ${shippingDays} days`
      : `Standard shipping · ${shippingDays} days`;
    const stockQuantity = product.stock?.quantity ?? product.product_stock_quantity ?? 0;
    const isInStock = product.stock?.inStock ?? (stockQuantity > 0);
    const stockText = isInStock ? `${stockQuantity} left` : "Out of stock";
    const currency = product.pricing?.currency || "INR";

    return (
      <ProductCard
        product_id={product.product_id}
        product_name={product.product_name}
        product_price={product.product_price}
        product_discount_price={product.product_discount_price}
        product_images={product.product_images}
        shop_id={product.shop_id}
        seller_id={product.seller_id}
        image={product.product_images?.[0] || product.media?.thumbnail}
        logoImage={handlers.getProductLogoImage?.(product)}
        discountBadge={hasDiscount && discountPercent > 0 ? `${discountPercent}% OFF` : undefined}
        storeName={productShop?.shop_name ?? productShop?.name ?? product.brand}
        title={product.product_name}
        rating={product.rating ?? 0}
        reviewsCount={product.reviewsCount ?? 0}
        soldCount={product.soldCount ?? 0}
        price={formatMoney(hasDiscount ? product.product_discount_price : product.product_price, currency)}
        oldPrice={hasDiscount ? formatMoney(product.product_price, currency) : undefined}
        shippingText={shippingText}
        stockText={stockText}
        isVerified={productShop?.isVerified}
        verificationLevel={productShop?.verificationLevel}
        href={productHref}
        actionLabel="View Product"
        onActionClick={() => handlers.onViewProduct?.(product)}
      />
    );
  }

  if (section === "services") {
    const service = item as ServiceData;
    const basePrice = service.service_price || service.pricing?.basePrice || 0;
    const currency = service.pricing?.currency || "INR";
    const priceUnit = service.pricing?.type === "hourly" ? "/hr" : "start";
    const durationMinutes = service.service_duration_minutes ?? service.duration?.estimatedMinutes ?? 60;
    const durationHours = Math.max(1, Math.round(durationMinutes / 60));
    const serviceImg = service.service_images?.[0] || service.media?.thumbnail || "";
    const providerAvatar = handlers.getServiceProviderAvatarImage?.(service);
    const serviceTags = (service.tags ?? []).slice(0, 3).map((tag) => ({ name: tag, color: "amber" }));
    const isPopular = (service.bookingCount ?? 0) >= 2000;
    const isAvailable = (service.status === "active" || service.status === "published") && (service.availability?.timeSlots?.length ?? 0) > 0;

    return (
      <ServicesCard
        service_id={service.service_id}
        provider_id={service.provider_id}
        seller_id={service.seller_id}
        service_name={service.service_name}
        service_description={service.service_description}
        service_price={basePrice}
        service_images={service.service_images}
        provider_name={handlers.getServiceProviderName?.(service) ?? `Provider ${service.provider_id.replace("provider_", "#")}`}
        provider_logo_url={providerAvatar}
        href={getServiceDetailHref(service.service_id)}
        onBook={() => handlers.onViewService?.(service)}
        actionLabel="View Service"
        serviceTitle={service.service_name}
        categories={service.categories}
        subcategories={service.subcategories}
        description={service.service_description}
        price={basePrice}
        currency={currency}
        priceUnit={priceUnit}
        duration={`${durationHours}h`}
        rating={service.rating}
        reviewsCount={service.reviewsCount}
        image={serviceImg}
        providerName={handlers.getServiceProviderName?.(service) ?? `Provider ${service.provider_id.replace("provider_", "#")}`}
        providerAvatarImage={providerAvatar}
        tags={serviceTags}
        isPopular={isPopular}
        availableNow={isAvailable}
      />
    );
  }

  const provider = item as ServiceProviderData;
  const service_areas = (provider.serviceAreas ?? []).map((area) => area.toLowerCase());
  const providerType = service_areas.some((area) => area.includes("remote") || area.includes("global")) ? "online_service" : "local_service";
  const providerVerification = handlers.getProviderVerification?.(provider);
  const providerServices = handlers.catalogIndex
    ? getServicesForProvider(provider, handlers.catalogIndex)
    : (handlers.servicesData ?? []).filter((s) => s.provider_id === provider.provider_id || (provider.seller_id && s.seller_id === provider.seller_id));

  const { isHybrid, resolvedSellerType } = handlers.catalogIndex
    ? resolveProviderHybridStatus(provider, handlers.catalogIndex)
    : (() => {
        const seller_id = provider.seller_id;
        const hasProducts = (handlers.productsData ?? []).some(
          (p) => (seller_id && p.seller_id === seller_id) || p.shop_id === provider.provider_id
        );
        const hasShop = (handlers.shopsData ?? []).some(
          (sh) => (seller_id && sh.seller_id === seller_id) || sh.shop_id === provider.provider_id
        );
        const isHyb =
          Boolean(hasProducts || hasShop) ||
          Boolean(provider.shop_type?.toLowerCase().includes("hybrid")) ||
          Boolean(provider.seller_type?.toLowerCase().includes("hybrid")) ||
          Boolean(provider.business?.type?.toLowerCase().includes("hybrid")) ||
          Boolean(provider.provider?.role?.toLowerCase().includes("hybrid"));
        return { isHybrid: isHyb, resolvedSellerType: (isHyb ? "HYBRID_SELLER" : "SERVICE_SELLER") as "HYBRID_SELLER" | "SERVICE_SELLER" };
      })();

  return (
    <ServiceProvidersCard
      provider_id={provider.provider_id}
      seller_id={provider.seller_id}
      provider_name={provider.provider_name}
      provider_logo_url={provider.provider_logo_url}
      provider_banner_url={provider.provider_banner_url}
      provider_description={provider.provider_description}
      provider_experience={provider.provider_experience}
      provider_rating={provider.provider_rating}
      slug={provider.slug || provider.provider_id}
      bannerImage={provider.provider_banner_url || provider.media?.bannerImage}
      avatarImage={provider.provider_logo_url || provider.media?.logoImage || provider.provider?.avatar}
      avatarBg={logoBgPalette[idx % logoBgPalette.length]}
      avatarText={(provider.provider_name || "").slice(0, 2).toUpperCase()}
      name={provider.provider_name}
      providerType={providerType}
      shop_type={resolvedSellerType}
      seller_type={resolvedSellerType}
      isHybrid={isHybrid}
      rating={provider.provider_rating ?? provider.rating}
      reviewsCount={provider.reviewsCount}
      experience={provider.provider_experience ? `${provider.provider_experience} yrs` : (provider.stats?.yearsOfExperience ? `${provider.stats.yearsOfExperience} yrs` : undefined)}
      years_on_platform={provider.provider_experience || provider.stats?.yearsOfExperience}
      servicesList={providerServices}
      servicesCount={providerServices.length}
      services_count={providerServices.length}
      categories={provider.categories ?? []}
      subcategories={provider.subcategories ?? []}
      jobsCompleted={provider.stats?.jobsCompleted}
      followers_count={provider.followersCount}
      distance={provider.distance}
      responseTime={provider.responseTime || provider.response_time || (provider.stats?.avgResponseTimeHours ? `< ${provider.stats.avgResponseTimeHours} hrs` : undefined)}
      rateLabel={provider.pricing?.pricingType === "fixed" ? "Project" : "From"}
      address={provider.contact?.address}
      city={provider.contact?.city}
      state={provider.contact?.state}
      country={provider.contact?.country}
      tags={provider.tags}
      isVerified={providerVerification?.isVerified ?? provider.isVerified}
      verificationLevel={providerVerification?.verificationLevel ?? provider.verificationLevel}
      onViewProvider={() => handlers.onViewProvider?.(provider)}
      actionLabel="Visit Provider"
    />
  );
}

type TrendingCarouselProps = {
  section: TrendingSection;
  items: TrendingItem[];
  title: string;
  handlers: TrendingHandlers;
};

const TrendingCarousel = memo(function TrendingCarousel({ section, items, title, handlers }: TrendingCarouselProps) {
  const [visibleCards, setVisibleCards] = useState(3);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [isTabActive, setIsTabActive] = useState(() =>
    typeof document !== "undefined" ? !document.hidden : true,
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );
  const manualPauseTimeoutRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchEndXRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      const listener = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
      mediaQuery.addEventListener("change", listener);
      return () => mediaQuery.removeEventListener("change", listener);
    }
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      setIsTabActive(!document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    if (!containerRef.current || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry?.isIntersecting ?? true);
      },
      { threshold: 0.05 },
    );

    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
    };
  }, []);

  const maxIndex = Math.max(0, items.length - Math.max(1, visibleCards));
  const boundedIndex = Math.min(activeIndex, maxIndex);

  useEffect(() => {
    const handleResize = () => {
      const measuredWidth = containerRef.current?.clientWidth || window.innerWidth;
      setVisibleCards(getVisibleCardCount(section, measuredWidth));
    };

    handleResize();

    window.addEventListener("resize", handleResize);
    let resizeObserver: ResizeObserver | null = null;
    if (containerRef.current && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      resizeObserver?.disconnect();
    };
  }, [section]);

  useEffect(() => {
    if (maxIndex <= 0 || isHovered || isUserPaused || !isVisible || !isTabActive || prefersReducedMotion) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, AUTO_ROTATE_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [maxIndex, isHovered, isUserPaused, isVisible, isTabActive, prefersReducedMotion]);

  useEffect(() => {
    return () => {
      if (manualPauseTimeoutRef.current) {
        window.clearTimeout(manualPauseTimeoutRef.current);
      }
    };
  }, []);

  const pauseOnManualInteraction = useCallback(() => {
    setIsUserPaused(true);

    if (manualPauseTimeoutRef.current) {
      window.clearTimeout(manualPauseTimeoutRef.current);
    }

    manualPauseTimeoutRef.current = window.setTimeout(() => {
      setIsUserPaused(false);
    }, MANUAL_PAUSE_MS);
  }, []);

  const moveNext = useCallback(() => {
    if (maxIndex <= 0) {
      return;
    }

    pauseOnManualInteraction();
    setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  }, [maxIndex, pauseOnManualInteraction]);

  const movePrev = useCallback(() => {
    if (maxIndex <= 0) {
      return;
    }

    pauseOnManualInteraction();
    setActiveIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  }, [maxIndex, pauseOnManualInteraction]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    pauseOnManualInteraction();
  }, [pauseOnManualInteraction]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    touchEndXRef.current = e.touches[0].clientX;
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (touchStartXRef.current === null || touchEndXRef.current === null) {
      return;
    }

    const deltaX = touchStartXRef.current - touchEndXRef.current;
    const minSwipeDistance = 45;

    if (deltaX > minSwipeDistance) {
      moveNext();
    } else if (deltaX < -minSwipeDistance) {
      movePrev();
    }

    touchStartXRef.current = null;
    touchEndXRef.current = null;
  }, [moveNext, movePrev]);

  const cardBasisPercent = 100 / Math.max(1, visibleCards);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={`Trending ${title}`}
      className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:p-4 lg:p-5"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="mb-3.5 flex items-center justify-between gap-2.5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-50 to-orange-50 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-amber-900 shadow-2xs mb-1">
            <AppIcon name="fire" className="text-amber-500 text-[10px]" aria-hidden="true" />
            <span>Trending Now</span>
          </div>
          <h3 className="text-base font-black text-slate-900 sm:text-lg lg:text-[1.1rem]">{title}</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Show previous trending item"
            onClick={movePrev}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <AppIcon name="chevron-left" className="text-xs" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Show next trending item"
            onClick={moveNext}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <AppIcon name="chevron-right" className="text-xs" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="-mx-1.5 overflow-hidden">
        <div
          className="flex items-stretch"
          style={{
            transform: `translateX(-${boundedIndex * cardBasisPercent}%)`,
            transition: !prefersReducedMotion ? `transform ${TRANSITION_MS}ms ease` : "none",
          }}
        >
          {items.map((item, idx) => {
            const key = `trending-${section}-${idx}`;

            return (
              <div key={key} style={{ flex: `0 0 ${cardBasisPercent}%` }} className="min-w-0 px-1.5 flex flex-col">
                {renderTrendingCard(section, item, idx, handlers)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});

export const TrendingShell = memo(function TrendingShell({ children, shopsData, productsData, servicesData, providersData }: TrendingShellProps) {
  const router = useRouter();
  const { activeView, selected_shop_id, selected_provider_id, selectedProductData, selectedServiceData, selectedEntity, selectedSection, setProviderDetailView, setShopDetailView, setProductDetailView, setServiceDetailView } = useMarketplaceCategories();
  const shopSlug = selectedEntity?.type === "shop" ? (selectedEntity.data.shop_slug || selectedEntity.data.slug) : null;
  const shopsById = useMemo(() => new Map((shopsData ?? []).map((shop) => [shop.shop_id, shop])), [shopsData]);
  const providersById = useMemo(() => new Map((providersData ?? []).map((provider) => [provider.provider_id, provider])), [providersData]);

  const detailTrendingConfig = useMemo(() => {
    if (activeView === "shop_detail") {
      const shopProducts = (productsData ?? []).filter((product) => product.shop_id === selected_shop_id).slice(0, DETAIL_TRENDING_ITEMS);
      const shopName = selectedEntity?.type === "shop" ? (selectedEntity.data.shop_name || selectedEntity.data.name) : "this Shop";

      return {
        section: "products" as TrendingSection,
        items: shopProducts as TrendingItem[],
        title: `Top Products from ${shopName}`,
        isDetailMode: true,
      };
    }

    if (activeView === "provider_detail") {
      const providerServices = (servicesData ?? []).filter((service) => service.provider_id === selected_provider_id).slice(0, DETAIL_TRENDING_ITEMS);
      const providerName = selectedEntity?.type === "provider" ? (selectedEntity.data.provider_name || selectedEntity.data.name) : "this Provider";

      return {
        section: "services" as TrendingSection,
        items: providerServices as TrendingItem[],
        title: `Top Services from ${providerName}`,
        isDetailMode: true,
      };
    }

    if (activeView === "product_detail" && selectedProductData) {
      const selectedCatKeys = new Set(normalizeTaxonomyValues(selectedProductData.categories).map((entry) => entry.toLowerCase()));
      const relatedProducts = (productsData ?? [])
        .filter((product) => product.product_id !== selectedProductData.product_id)
        .filter((product) => {
          const productCats = normalizeTaxonomyValues(product.categories);
          return productCats.some((entry) => selectedCatKeys.has(entry.toLowerCase())) || product.shop_id === selectedProductData.shop_id;
        })
        .slice(0, DETAIL_TRENDING_ITEMS);

      return {
        section: "products" as TrendingSection,
        items: relatedProducts as TrendingItem[],
        title: `Related to ${selectedProductData.product_name}`,
        isDetailMode: true,
      };
    }

    if (activeView === "service_detail" && selectedServiceData) {
      const selectedCatKeys = new Set(normalizeTaxonomyValues(selectedServiceData.categories).map((entry) => entry.toLowerCase()));
      const relatedServices = (servicesData ?? [])
        .filter((service) => service.service_id !== selectedServiceData.service_id)
        .filter((service) => {
          const serviceCats = normalizeTaxonomyValues(service.categories);
          return service.provider_id === selectedServiceData.provider_id || serviceCats.some((entry) => selectedCatKeys.has(entry.toLowerCase()));
        })
        .slice(0, DETAIL_TRENDING_ITEMS);

      return {
        section: "services" as TrendingSection,
        items: relatedServices as TrendingItem[],
        title: `Related to ${selectedServiceData.service_name}`,
        isDetailMode: true,
      };
    }

    return null;
  }, [activeView, productsData, selectedEntity, selectedProductData, selected_provider_id, selectedServiceData, selected_shop_id, servicesData]);

  const globalTopItems = useMemo(() => {
    if (selectedSection === "shops") {
      return [...(shopsData ?? [])].sort((a, b) => (b.wishlistCount ?? 0) - (a.wishlistCount ?? 0)).slice(0, MAX_TRENDING_ITEMS);
    }

    if (selectedSection === "products") {
      return [...(productsData ?? [])].sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0)).slice(0, MAX_TRENDING_ITEMS);
    }

    if (selectedSection === "services") {
      return [...(servicesData ?? [])].sort((a, b) => (b.bookingCount ?? 0) - (a.bookingCount ?? 0)).slice(0, MAX_TRENDING_ITEMS);
    }

    return [...(providersData ?? [])].sort((a, b) => (b.bookingCount ?? 0) - (a.bookingCount ?? 0)).slice(0, MAX_TRENDING_ITEMS);
  }, [selectedSection, shopsData, productsData, servicesData, providersData]);

  const section = detailTrendingConfig?.section ?? selectedSection;
  const items = detailTrendingConfig?.items ?? globalTopItems;
  const title = detailTrendingConfig?.title ?? `Top 10 ${section}`;
  const isDetailMode = detailTrendingConfig?.isDetailMode ?? false;

  const catalogIndex = useMemo(
    () => buildProviderCatalogIndex({ productsData, shopsData, servicesData }),
    [productsData, shopsData, servicesData],
  );

  const handlers: TrendingHandlers = useMemo(
    () => ({
      onVisitShop: (shop) => {
        setShopDetailView(shop);
        router.push(getShopDetailHref(shop.shop_slug || shop.shop_id));
      },
      onViewProvider: (provider) => {
        setProviderDetailView(provider);
        router.push(getProviderDetailHref(provider.slug || provider.provider_id));
      },
      onViewProduct: activeView === "shop_detail" ? undefined : (product) => {
        setProductDetailView(product);
        router.push(getProductDetailHref(product.product_slug || product.product_id));
      },
      onViewService: (service) => {
        setServiceDetailView(service);
        router.push(getServiceDetailHref(service.service_id || service.slug || ""));
      },
      getProductLogoImage: (product) => shopsById.get(product.shop_id)?.shop_logo_url || shopsById.get(product.shop_id)?.media?.logoImage,
      getProductShopData: (product) => shopsById.get(product.shop_id),
      getServiceProviderName: (service) => providersById.get(service.provider_id)?.provider_name ?? providersById.get(service.provider_id)?.name ?? `Provider ${service.provider_id.replace("provider_", "#")}`,
      getServiceProviderAvatarImage: (service) => {
        const provider = providersById.get(service.provider_id);
        return provider?.provider_logo_url || provider?.media?.logoImage || provider?.provider?.avatar;
      },
      getProviderVerification: (provider) => ({
        isVerified: provider.isVerified,
        verificationLevel: provider.verificationLevel,
      }),
      getProductHref: (product) => {
        if (activeView === "shop_detail" && shopSlug) {
          return getShopProductDetailHref(shopSlug, product.product_slug || product.product_id);
        }

        return getProductDetailHref(product.product_slug || product.product_id);
      },
      preventProductNavigation: false,
      preventServiceNavigation: false,
      servicesData,
      shopsData,
      productsData,
      catalogIndex,
    }),
    [activeView, catalogIndex, productsData, providersById, router, servicesData, setProductDetailView, setProviderDetailView, setServiceDetailView, setShopDetailView, shopSlug, shopsById, shopsData],
  );

  const carouselKey = useMemo(() => {
    const ids = items
      .map((item) => {
        const row = item as Record<string, unknown>;
        return String(row.product_id || row.service_id || row.shop_id || row.provider_id || "");
      })
      .join("-");

    return `${activeView}-${section}-${ids}`;
  }, [activeView, section, items]);

  const shouldRenderChildren = Boolean(children) && !isDetailMode;

  return (
    <section role="region" aria-label="Trending Marketplace Highlights" className="border-y border-slate-200/90 bg-slate-50/70">
      <div className={`${TRENDING_SHELL_MAX_WIDTH_CLASS} px-3 py-4 sm:px-4 sm:py-4 lg:px-5 lg:py-5 xl:px-6`}>
        {shouldRenderChildren ? (
          children
        ) : items.length === 0 ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500"
          >
            <AppIcon name="fire-flame-curved" className="mb-2 text-2xl text-amber-400" aria-hidden="true" />
            <p className="font-bold text-slate-800">No trending items available right now</p>
            <p className="mt-1 text-xs text-slate-500">Check back soon for freshly trending storefronts, products, and services.</p>
          </div>
        ) : (
          <TrendingCarousel key={carouselKey} section={section} items={items} title={title} handlers={handlers} />
        )}
      </div>
    </section>
  );
});

