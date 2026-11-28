"use client";

import type { ReactNode } from "react";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { HeroBannerShell } from "@/components/layout/hero/HeroBannerShell";
import { MainAreaShell } from "@/components/layout/main/MainAreaShell";
import { MainSectionShell } from "@/components/layout/main/MainSectionShell";
import { IndividualProviderShell } from "@/components/layout/provider/IndividualProviderShell";
import { IndividualProductShell } from "@/components/layout/product/IndividualProductShell";
import { IndividualServiceShell } from "@/components/layout/service/IndividualServiceShell";
import { IndividualShopShell } from "@/components/layout/shop/IndividualShopShell";
import { SidebarShell } from "@/components/layout/sidebar/SidebarShell";
import { TrendingShell } from "@/components/layout/trending/TrendingShell";
import { ProductCard } from "@/features/products/components/ProductCard";
import { ProductSidebar } from "@/features/products/components/ProductSidebar";
import { ServicesCard } from "@/features/services/components/ServicesCard";
import { ServicesSidebar } from "@/features/services/components/ServicesSidebar";
import { ServiceProvidersCard } from "@/features/providers/components/ServiceProvidersCard";
import { ServiceProvidersSidebar } from "@/features/providers/components/ServiceProvidersSidebar";
import { ShopCard } from "@/features/shop/components/ShopCard";
import { ShopSidebar } from "@/features/shop/components/ShopSidebar";
import { PRODUCT_CARD_GRID_CLASS, PROVIDER_CARD_GRID_CLASS, SERVICE_CARD_GRID_CLASS, SHOP_CARD_GRID_CLASS } from "@/constants/cardLayout";
import type { ProductData } from "@/lib/productData";
import type { ServiceData } from "@/lib/serviceData";
import { useMarketplaceCatalogSafe, useMarketplaceCategory } from "@/store/marketplaceCategoryContext";
import type { MarketplaceViewMode } from "@/store/marketplaceCategoryContext";
import type { ServiceProviderData } from "@/types/provider";
import type { ShopData } from "@/types/shop";
import { getProductDetailHref, getProviderDetailHref, getServiceDetailHref, getShopDetailHref, getShopProductDetailHref } from "@/utils/detailRoutes";
import { formatMoney } from "@/utils/formatters";
import { filterProductsForNavbarCategory, filterProvidersForNavbarCategory, filterServicesForNavbarCategory, filterShopsForNavbarCategory } from "@/utils/navbarCategoryFilter";
import {
  buildProviderCatalogIndex,
  getServicesForProvider,
  resolveProviderHybridStatus,
} from "@/utils/providerCatalogIndexing";
import { calculateHeroMetrics, type HeroBannerMetrics } from "@/features/home/utils/heroMetrics";

export interface MainSiteShellProps {
  sidebar?: ReactNode;
  trending?: ReactNode;
  children: ReactNode;
  shopsData?: ShopData[];
  providersData?: ServiceProviderData[];
  productsData?: ProductData[];
  servicesData?: ServiceData[];
  selectedShop?: ShopData;
  selectedProvider?: ServiceProviderData;
  selectedProduct?: ProductData;
  selectedService?: ServiceData;
  cardsClassName?: string;
  storesCount?: number;
  productsCount?: number;
  servicesCount?: number;
  averageRating?: number;
}

const logoBgPalette = ["bg-amber-500", "bg-emerald-600", "bg-rose-600", "bg-amber-600", "bg-cyan-600", "bg-orange-500"];

const categoryKey = (value?: string) => (value || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

const getShopSearchText = (shop: ShopData) =>
  `${shop.shop_name} ${shop.shop_description || shop.description || ""} ${shop.tagline || ""} ${(shop.seller_space_categories ?? []).join(" ")} ${(shop.seller_space_subcategories ?? []).join(" ")} ${(shop.tags ?? []).map((tag) => tag.name).join(" ")}`;
const getShopRating = (shop: ShopData) => shop.rating;

const getProductSearchText = (product: ProductData) =>
  `${product.product_name || product.name || ""} ${product.brand || ""} ${product.category || ""} ${product.subCategory || ""} ${product.product_description || product.description || ""} ${(product.tags || []).join(" ")}`;
const getProductRating = (product: ProductData) => product.rating ?? 0;
const getProductPrice = (product: ProductData) =>
  (product.product_discount_price ?? 0) > 0 ? (product.product_discount_price ?? 0) : (product.product_price ?? 0);

const getServiceSearchText = (service: ServiceData) =>
  `${service.service_name || service.name || ""} ${service.service_description || service.description || ""} ${(service.tags ?? []).join(" ")} ${service.category || ""} ${service.subCategory ?? ""}`;
const getServiceRating = (service: ServiceData) => service.rating ?? 0;
const getServicePrice = (service: ServiceData) => service.service_price || service.pricing?.basePrice || 0;

const getProviderSearchText = (provider: ServiceProviderData) =>
  `${provider.provider_name} ${provider.provider_description || provider.description} ${provider.tagline || ""} ${(provider.seller_space_categories ?? []).join(" ")} ${(provider.seller_space_subcategories ?? []).join(" ")} ${(provider.tags ?? []).map((tag) => tag.name).join(" ")}`;
const getProviderRating = (provider: ServiceProviderData) =>
  provider.provider_rating ?? provider.rating ?? 0;

export const MainSiteShell = memo(function MainSiteShell({
  sidebar,
  trending,
  children,
  shopsData,
  providersData,
  productsData,
  servicesData,
  selectedShop,
  selectedProvider,
  selectedProduct,
  selectedService,
  cardsClassName,
  storesCount,
  productsCount,
  servicesCount,
  averageRating,
}: MainSiteShellProps) {
  const [fetchedMetrics, setFetchedMetrics] = useState<Partial<HeroBannerMetrics> | null>(null);

  // If catalog props are missing or empty, fetch from /api/categories to dynamically populate banner counts
  useEffect(() => {
    const hasCatalogEntities =
      (shopsData && shopsData.length > 0) ||
      (productsData && productsData.length > 0) ||
      (servicesData && servicesData.length > 0);

    if (hasCatalogEntities) {
      return;
    }

    let isSubscribed = true;
    const fetchCategoryMetrics = async () => {
      try {
        const response = await fetch("/api/categories");
        if (!response.ok) return;
        const result = await response.json();
        const payload = result?.data || result;
        if (isSubscribed && payload) {
          setFetchedMetrics({
            storesCount: typeof payload.total_shops === "number" ? payload.total_shops : undefined,
            productsCount: typeof payload.total_products === "number" ? payload.total_products : undefined,
            servicesCount: typeof payload.total_services === "number" ? payload.total_services : undefined,
            averageRating: typeof payload.average_rating === "number" ? payload.average_rating : undefined,
          });
        }
      } catch {
        // Silently catch in offline or non-browser environments
      }
    };

    void fetchCategoryMetrics();
    return () => {
      isSubscribed = false;
    };
  }, [shopsData, productsData, servicesData]);

  const bannerMetrics = useMemo(() => {
    return calculateHeroMetrics({
      shopsData,
      productsData,
      servicesData,
      providersData,
      explicitMetrics: {
        storesCount: storesCount ?? fetchedMetrics?.storesCount,
        productsCount: productsCount ?? fetchedMetrics?.productsCount,
        servicesCount: servicesCount ?? fetchedMetrics?.servicesCount,
        averageRating: averageRating ?? fetchedMetrics?.averageRating,
      },
    });
  }, [
    shopsData,
    productsData,
    servicesData,
    providersData,
    storesCount,
    productsCount,
    servicesCount,
    averageRating,
    fetchedMetrics,
  ]);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [servicesSearchQuery, setServicesSearchQuery] = useState("");
  const [servicesActiveCategory, setServicesActiveCategory] = useState("all");
  const [servicesSortBy, setServicesSortBy] = useState("relevance");
  const [servicesMinRating, setServicesMinRating] = useState(0);
  const [servicesPriceRange, setServicesPriceRange] = useState<[number, number]>([0, 100000]);
  const [servicesAvailableOnly, setServicesAvailableOnly] = useState(false);
  const [servicesPopularOnly, setServicesPopularOnly] = useState(false);
  const [servicesSelectedLocations, setServicesSelectedLocations] = useState<string[]>([]);
  const {
    selectedCategory,
    selectedNavbarCategories,
    viewMode,
    selectedEntity,
    selected_product_id,
    selected_service_id,
    resetViewMode,
  } = useMarketplaceCategory();
  const catalogContext = useMarketplaceCatalogSafe();
  const setCatalogData = catalogContext?.setCatalogData;

  useEffect(() => {
    if (setCatalogData && (shopsData || productsData || servicesData || providersData)) {
      setCatalogData({
        shops: shopsData,
        products: productsData,
        services: servicesData,
        providers: providersData,
      });
    }
  }, [shopsData, productsData, servicesData, providersData, setCatalogData]);
  const router = useRouter();
  const pathname = usePathname() ?? "";

  const shopRouteMatch = pathname.match(/^\/shop\/([^/]+)(?:\/([^/]+))?\/?$/);
  const productRouteMatch = pathname.match(/^\/product\/([^/]+)\/?$/);
  const serviceRouteMatch = pathname.match(/^\/service\/([^/]+)\/?$/);
  const routeShopSlug = shopRouteMatch?.[1] ?? null;
  const route_product_id = shopRouteMatch?.[2] ?? null;
  const route_standalone_product_id = productRouteMatch?.[1] ?? null;
  const route_standalone_service_id = serviceRouteMatch?.[1] ?? null;
  const isShopDetailRoute = pathname.startsWith("/shop/");
  const is_shop_product_route = Boolean(routeShopSlug && route_product_id);
  const isProviderDetailRoute = pathname.startsWith("/provider/");
  const is_standalone_product_route = Boolean(route_standalone_product_id);
  const is_standalone_service_route = Boolean(route_standalone_service_id);
  const isShopListRoute = pathname === "/" || pathname === "/shops";
  const isProductListRoute = pathname === "/" || pathname === "/products";
  const isServiceListRoute = pathname === "/" || pathname === "/services";
  const isProviderListRoute = pathname === "/" || pathname === "/providers";

  const detailMode: MarketplaceViewMode = is_shop_product_route || is_standalone_product_route ? "productDetail" : is_standalone_service_route ? "serviceDetail" : isShopDetailRoute ? "shopDetail" : isProviderDetailRoute ? "providerDetail" : viewMode;
  const resolvedShop = selectedShop ?? (selectedEntity?.type === "shop" ? selectedEntity.data : undefined);
  const resolvedProvider = selectedProvider ?? (selectedEntity?.type === "provider" ? selectedEntity.data : undefined);
  const resolvedService = selectedService ?? (selectedEntity?.type === "service" ? selectedEntity.data : undefined) ?? (servicesData ?? []).find((service) => {
    const sId = selected_service_id?.toLowerCase();
    const rId = route_standalone_service_id?.toLowerCase();
    return (
      (sId && (service.service_id?.toLowerCase() === sId || service.id?.toLowerCase() === sId || service.service_slug?.toLowerCase() === sId || service.slug?.toLowerCase() === sId)) ||
      (rId && (service.service_id?.toLowerCase() === rId || service.id?.toLowerCase() === rId || service.service_slug?.toLowerCase() === rId || service.slug?.toLowerCase() === rId))
    );
  });
  const target_resolved_shop_id = selectedShop ? (selectedShop.shop_id || selectedShop.id) : null;
  const routeScopedProduct = is_shop_product_route && selectedShop && route_product_id
    ? (productsData ?? []).find((product) => {
        const pId = route_product_id.toLowerCase();
        const matchesId = (
          product.product_id?.toLowerCase() === pId ||
          product.id?.toLowerCase() === pId ||
          product.product_slug?.toLowerCase() === pId ||
          product.slug?.toLowerCase() === pId
        );
        const p_shop_id = product.shop_id;
        const matchesShop = Boolean(target_resolved_shop_id && p_shop_id && String(p_shop_id).toLowerCase() === String(target_resolved_shop_id).toLowerCase());
        const matchesSeller = Boolean(selectedShop.seller_id && product.seller_id && String(product.seller_id).toLowerCase() === String(selectedShop.seller_id).toLowerCase());
        return matchesId && (matchesShop || matchesSeller);
      })
    : undefined;
  const resolvedProduct = routeScopedProduct
    ?? selectedProduct
    ?? (selectedEntity?.type === "product" ? selectedEntity.data : undefined)
    ?? (productsData ?? []).find((product) => {
        const sId = selected_product_id?.toLowerCase();
        const rId = route_standalone_product_id?.toLowerCase();
        return (
          (sId && (product.product_id?.toLowerCase() === sId || product.id?.toLowerCase() === sId || product.product_slug?.toLowerCase() === sId || product.slug?.toLowerCase() === sId)) ||
          (rId && (product.product_id?.toLowerCase() === rId || product.id?.toLowerCase() === rId || product.product_slug?.toLowerCase() === rId || product.slug?.toLowerCase() === rId))
        );
      });
  const isShopDetailView = detailMode === "shopDetail" && Boolean(resolvedShop);
  const isProviderDetailView = detailMode === "providerDetail" && Boolean(resolvedProvider);
  const isProductDetailView = detailMode === "productDetail" && Boolean(resolvedProduct);
  const isServiceDetailView = detailMode === "serviceDetail" && Boolean(resolvedService);
  const shouldRenderShopListLayout = detailMode === "default" && (pathname === "/shops" || (isShopListRoute && selectedCategory === "shops"));
  const shouldRenderProductListLayout = detailMode === "default" && (pathname === "/products" || (isProductListRoute && selectedCategory === "products"));
  const shouldRenderServiceListLayout = detailMode === "default" && (pathname === "/services" || (isServiceListRoute && selectedCategory === "services"));
  const shouldRenderProviderListLayout = detailMode === "default" && (pathname === "/providers" || (isProviderListRoute && selectedCategory === "providers"));

  const navbarFilteredShops = useMemo(
    () => filterShopsForNavbarCategory(shopsData ?? [], selectedNavbarCategories.shops),
    [selectedNavbarCategories.shops, shopsData],
  );

  const navbarFilteredProducts = useMemo(
    () => filterProductsForNavbarCategory(productsData ?? [], selectedNavbarCategories.products),
    [productsData, selectedNavbarCategories.products],
  );

  const navbarFilteredProviders = useMemo(
    () => filterProvidersForNavbarCategory(providersData ?? [], selectedNavbarCategories.serviceProviders),
    [providersData, selectedNavbarCategories.serviceProviders],
  );

  const navbarFilteredServices = useMemo(
    () => filterServicesForNavbarCategory(servicesData ?? [], selectedNavbarCategories.allServices),
    [selectedNavbarCategories.allServices, servicesData],
  );

  const shopById = useMemo(() => {
    const map = new Map<string, ShopData>();
    for (const shop of shopsData ?? []) {
      if (shop.shop_id) {
        map.set(shop.shop_id, shop);
        map.set(shop.shop_id.toLowerCase(), shop);
      }
      if (shop.id) {
        map.set(shop.id, shop);
        map.set(shop.id.toLowerCase(), shop);
      }
      if (shop.seller_id) {
        map.set(`seller:${shop.seller_id.toLowerCase()}`, shop);
      }
    }
    return map;
  }, [shopsData]);

  const providerById = useMemo(() => {
    const map = new Map<string, ServiceProviderData>();
    for (const provider of providersData ?? []) {
      if (provider.provider_id) {
        map.set(provider.provider_id, provider);
        map.set(provider.provider_id.toLowerCase(), provider);
      }
      if (provider.id) {
        map.set(provider.id, provider);
        map.set(provider.id.toLowerCase(), provider);
      }
      if (provider.seller_id) {
        map.set(`seller:${provider.seller_id.toLowerCase()}`, provider);
        map.set(provider.seller_id, provider);
        map.set(provider.seller_id.toLowerCase(), provider);
      }
    }
    return map;
  }, [providersData]);

  const catalogIndex = useMemo(
    () => buildProviderCatalogIndex({ productsData, shopsData, servicesData }),
    [productsData, shopsData, servicesData],
  );

  const handleBackToListing = useCallback(() => {
    resetViewMode();
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }

    if (is_standalone_product_route) {
      router.push("/products");
      return;
    }

    if (is_standalone_service_route) {
      router.push("/services");
      return;
    }

    if (is_shop_product_route && routeShopSlug) {
      router.push(getShopDetailHref(routeShopSlug));
      return;
    }

    router.push("/");
  }, [is_shop_product_route, is_standalone_product_route, is_standalone_service_route, resetViewMode, routeShopSlug, router]);

  if (shouldRenderShopListLayout) {
    const shopCategories = Array.from(new Set(navbarFilteredShops.flatMap((shop) => shop.seller_space_categories ?? []).filter((c): c is string => Boolean(c)))).slice(0, 10);

    return (
      <div id="main-content" className="space-y-4 lg:space-y-5">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-gradient-to-r focus:from-amber-400 focus:to-orange-500 focus:text-slate-950 focus:font-extrabold focus:rounded-xl focus:shadow-xl focus:ring-2 focus:ring-slate-950"
        >
          Skip to main content
        </a>
        <HeroBannerShell
          storesCount={bannerMetrics.storesCount}
          productsCount={bannerMetrics.productsCount}
          servicesCount={bannerMetrics.servicesCount}
          averageRating={bannerMetrics.averageRating}
        />

        <MainAreaShell>
          <SidebarShell variant="panel" mobileOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} title="Shop Filters" icon="fa-solid fa-store">
            <ShopSidebar isOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} categories={shopCategories} embedded />
          </SidebarShell>

          <MainSectionShell
            enableUniversal
            activeType="shops"
            dataList={navbarFilteredShops}
            sidebarToggleLabel="Shop Filters"
            onToggleSidebar={() => setMobileSidebarOpen(true)}
            defaultItemsPerPage={20}
            cardsClassName={SHOP_CARD_GRID_CLASS}
            getSearchText={getShopSearchText}
            getRating={getShopRating}
            renderCard={(shop, idx) => (
              <ShopCard
                key={shop.shop_id}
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
                  catalogIndex.productCountByShopOrSeller.get(shop.shop_id) ??
                  (shop.seller_id ? catalogIndex.productCountByShopOrSeller.get(`seller:${shop.seller_id}`) : undefined) ??
                  shop.stats?.productsCount ??
                  0
                }
                followersCount={shop.followersCount ?? 0}
                seller_full_name={shop.seller_full_name || shop.seller?.name || shop.seller?.fullName || shop.ownerName}
                seller_category={shop.seller?.role || "Individual Seller"}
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
                onVisitShop={() => router.push(getShopDetailHref(shop.shop_slug || shop.shop_id))}
              />
            )}
          />
        </MainAreaShell>

        <TrendingShell shopsData={shopsData} productsData={productsData} servicesData={servicesData} providersData={providersData} />
      </div>
    );
  }

  if (shouldRenderProductListLayout) {
    const productCategories = Array.from(new Set(navbarFilteredProducts.map((product) => product.category).filter((c): c is string => Boolean(c)))).slice(0, 12);

    return (
      <div id="main-content" className="space-y-4 lg:space-y-5">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-gradient-to-r focus:from-amber-400 focus:to-orange-500 focus:text-slate-950 focus:font-extrabold focus:rounded-xl focus:shadow-xl focus:ring-2 focus:ring-slate-950"
        >
          Skip to main content
        </a>
        <HeroBannerShell
          storesCount={bannerMetrics.storesCount}
          productsCount={bannerMetrics.productsCount}
          servicesCount={bannerMetrics.servicesCount}
          averageRating={bannerMetrics.averageRating}
        />
        <MainAreaShell>
          <SidebarShell variant="panel" mobileOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} title="Product Filters" icon="fa-solid fa-boxes-stacked">
            <ProductSidebar isOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} categories={productCategories} embedded />
          </SidebarShell>

          <MainSectionShell
            enableUniversal
            activeType="products"
            dataList={navbarFilteredProducts}
            cardsClassName={PRODUCT_CARD_GRID_CLASS}
            supportsPriceFilter
            sidebarToggleLabel="Product Filters"
            onToggleSidebar={() => setMobileSidebarOpen(true)}
            defaultItemsPerPage={20}
            getSearchText={getProductSearchText}
            getRating={getProductRating}
            getPrice={getProductPrice}
            renderCard={(product, idx) => {
              const hasDiscount = product.product_discount_price > 0 && product.product_discount_price < product.product_price;
              const discountPercent = product.pricing?.discountPercent ?? (hasDiscount && product.product_price > 0 ? Math.round(((product.product_price - product.product_discount_price) / product.product_price) * 100) : 0);
              const shippingDays = product.shipping?.estimatedDays || "3-5";
              const shippingText = product.shipping?.freeShipping
                ? `Free shipping · ${shippingDays} days`
                : `$4.99 shipping · ${shippingDays} days`;
              const stockQuantity = product.stock?.quantity ?? product.product_stock_quantity ?? 0;
              const isInStock = product.stock?.inStock ?? (stockQuantity > 0);
              const stockText = isInStock ? `${stockQuantity} left` : "Out of stock";
              const productShop =
                (product.shop_id ? (shopById.get(product.shop_id) ?? shopById.get(product.shop_id.toLowerCase())) : undefined) ??
                (product.seller_id ? shopById.get(`seller:${product.seller_id.toLowerCase()}`) : undefined);
              const currency = product.pricing?.currency || "INR";

              return (
                <ProductCard
                  key={`${product.product_id}-${idx}`}
                  product_id={product.product_id}
                  product_name={product.product_name}
                  product_price={product.product_price}
                  product_discount_price={product.product_discount_price}
                  product_images={product.product_images}
                  shop_id={product.shop_id}
                  seller_id={product.seller_id}
                  href={getProductDetailHref(product.product_slug || product.product_id)}
                  image={product.product_images?.[0] || product.media?.thumbnail}
                  logoImage={productShop?.shop_logo_url || productShop?.media?.logoImage}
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
                  actionLabel="View Product"
                />
              );
            }}
          />
        </MainAreaShell>

        <TrendingShell shopsData={shopsData} productsData={productsData} servicesData={servicesData} providersData={providersData} />
      </div>
    );
  }

  if (shouldRenderServiceListLayout) {
    const serviceCategories = Array.from(new Set(navbarFilteredServices.map((service) => categoryKey(service.category)))).slice(0, 16);
    const serviceLocations = Array.from(new Set(navbarFilteredServices.flatMap((service) => service.serviceAreas ?? []).filter((loc): loc is string => Boolean(loc)))).slice(0, 24);

    const filteredServices = navbarFilteredServices.filter((service) => {
      if (servicesActiveCategory !== "all" && categoryKey(service.category) !== servicesActiveCategory) {
        return false;
      }

      if (servicesSearchQuery) {
        const q = servicesSearchQuery.toLowerCase();
        const haystack = `${service.service_name || service.name || ""} ${service.service_description || service.description || ""} ${(service.tags || []).join(" ")} ${service.subCategory || ""} ${service.category || ""}`.toLowerCase();
        if (!haystack.includes(q)) {
          return false;
        }
      }

      if (servicesMinRating > 0 && (service.rating ?? 0) < servicesMinRating) {
        return false;
      }

      const sPrice = service.service_price || service.pricing?.basePrice || 0;
      if (servicesPriceRange[1] < 100000 && (sPrice < servicesPriceRange[0] || sPrice > servicesPriceRange[1])) {
        return false;
      }

      if (servicesAvailableOnly && service.status !== "active") {
        return false;
      }

      if (servicesPopularOnly && (service.bookingCount ?? 0) < 1000) {
        return false;
      }

      if (servicesSelectedLocations.length > 0 && !(service.serviceAreas || []).some((area) => servicesSelectedLocations.includes(area))) {
        return false;
      }

      return true;
    });

    const sortedServices = [...filteredServices].sort((a, b) => {
      const pA = a.service_price || a.pricing?.basePrice || 0;
      const pB = b.service_price || b.pricing?.basePrice || 0;

      if (servicesSortBy === "price_low_high") {
        return pA - pB;
      }

      if (servicesSortBy === "price_high_low") {
        return pB - pA;
      }

      if (servicesSortBy === "rating_high") {
        return (b.rating ?? 0) - (a.rating ?? 0);
      }

      return (b.bookingCount ?? 0) - (a.bookingCount ?? 0);
    });

    return (
      <div id="main-content" className="space-y-4 lg:space-y-5">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-gradient-to-r focus:from-amber-400 focus:to-orange-500 focus:text-slate-950 focus:font-extrabold focus:rounded-xl focus:shadow-xl focus:ring-2 focus:ring-slate-950"
        >
          Skip to main content
        </a>
        <HeroBannerShell
          storesCount={bannerMetrics.storesCount}
          productsCount={bannerMetrics.productsCount}
          servicesCount={bannerMetrics.servicesCount}
          averageRating={bannerMetrics.averageRating}
        />

        <MainAreaShell>
          <SidebarShell variant="panel" mobileOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} title="Service Filters" icon="fa-solid fa-list-check">
            <ServicesSidebar
              searchQuery={servicesSearchQuery}
              setSearchQuery={setServicesSearchQuery}
              activeCategory={servicesActiveCategory}
              setActiveCategory={setServicesActiveCategory}
              sortBy={servicesSortBy}
              setSortBy={setServicesSortBy}
              minRating={servicesMinRating}
              setMinRating={setServicesMinRating}
              priceRange={servicesPriceRange}
              setPriceRange={setServicesPriceRange}
              availableOnly={servicesAvailableOnly}
              setAvailableOnly={setServicesAvailableOnly}
              popularOnly={servicesPopularOnly}
              setPopularOnly={setServicesPopularOnly}
              selectedLocations={servicesSelectedLocations}
              setSelectedLocations={setServicesSelectedLocations}
              locationOptions={serviceLocations}
              categoryGroups={[{ group: "All Services", categories: serviceCategories }]}
              isOpen={mobileSidebarOpen}
              onClose={() => setMobileSidebarOpen(false)}
              embedded
            />
          </SidebarShell>

          <MainSectionShell
            enableUniversal
            activeType="services"
            dataList={sortedServices}
            cardsClassName={SERVICE_CARD_GRID_CLASS}
            supportsPriceFilter
            sidebarToggleLabel="Service Filters"
            onToggleSidebar={() => setMobileSidebarOpen(true)}
            defaultItemsPerPage={20}
            getSearchText={getServiceSearchText}
            getRating={getServiceRating}
            getPrice={getServicePrice}
            renderCard={(service) => {
              const serviceProvider =
                (service.provider_id ? (providerById.get(service.provider_id) ?? providerById.get(service.provider_id.toLowerCase())) : undefined) ??
                (service.seller_id ? (providerById.get(`seller:${service.seller_id.toLowerCase()}`) ?? providerById.get(service.seller_id) ?? providerById.get(service.seller_id.toLowerCase())) : undefined);
              const fallbackShop = service.seller_id ? (shopById.get(service.seller_id) ?? shopById.get(service.seller_id.toLowerCase()) ?? shopById.get(`seller:${service.seller_id.toLowerCase()}`)) : undefined;
              const basePrice = service.service_price || service.pricing?.basePrice || 0;
              const currency = service.pricing?.currency || "INR";
              const priceUnit = service.pricing?.type === "hourly" ? "/hr" : "start";
              const durationMinutes = service.service_duration_minutes ?? service.duration?.estimatedMinutes ?? 60;
              const durationHours = Math.max(1, Math.round(durationMinutes / 60));
              const serviceImg = service.service_images?.[0] || service.media?.thumbnail || "";
              const providerAvatar = serviceProvider?.provider_logo_url || serviceProvider?.media?.logoImage || serviceProvider?.provider?.avatar;
              const serviceCategoryVal = categoryKey(service.category || service.service_category_id);
              const serviceTags = (service.tags ?? []).slice(0, 3).map((tag) => ({ name: tag, color: "amber" }));
              const isPopular = (service.bookingCount ?? 0) >= 2000;
              const isAvailable = (service.status === "active" || service.status === "published");
              const resolvedProviderName = serviceProvider?.provider_name ?? serviceProvider?.name ?? fallbackShop?.shop_name ?? (service.provider_id ? `Provider ${service.provider_id.replace("provider_", "#")}` : "Service Partner");

              return (
                <ServicesCard
                  key={service.service_id}
                  service_id={service.service_id}
                  provider_id={service.provider_id}
                  seller_id={service.seller_id}
                  service_name={service.service_name}
                  service_description={service.service_description}
                  service_price={basePrice}
                  service_images={service.service_images}
                  provider_name={resolvedProviderName}
                  provider_logo_url={providerAvatar}
                  href={getServiceDetailHref(service.service_id)}
                  actionLabel="View Service"
                  serviceTitle={service.service_name}
                  serviceCategory={serviceCategoryVal}
                  description={service.service_description}
                  price={basePrice}
                  currency={currency}
                  priceUnit={priceUnit}
                  duration={`${durationHours}h`}
                  rating={service.rating}
                  reviewsCount={service.reviewsCount}
                  image={serviceImg}
                  providerName={resolvedProviderName}
                  providerAvatarImage={providerAvatar}
                  tags={serviceTags}
                  isPopular={isPopular}
                  availableNow={isAvailable}
                />
              );
            }}
          />
        </MainAreaShell>

        <TrendingShell shopsData={shopsData} productsData={productsData} servicesData={servicesData} providersData={providersData} />
      </div>
    );
  }

  if (isServiceDetailView) {
    return (
      <div id="main-content" className="space-y-4 lg:space-y-5">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-gradient-to-r focus:from-amber-400 focus:to-orange-500 focus:text-slate-950 focus:font-extrabold focus:rounded-xl focus:shadow-xl focus:ring-2 focus:ring-slate-950"
        >
          Skip to main content
        </a>
        <IndividualServiceShell
          selected_service_id={(resolvedService as ServiceData | undefined)?.service_id ?? (resolvedService as ServiceData | undefined)?.id ?? selected_service_id}
          servicesData={servicesData}
          providersData={providersData}
          onBackToListing={handleBackToListing}
          onSelectService={(service) => router.push(getServiceDetailHref(service.service_id))}
          onViewProvider={(provider) => router.push(getProviderDetailHref(provider.slug || provider.provider_id))}
        />

        <TrendingShell shopsData={shopsData} productsData={productsData} servicesData={servicesData} providersData={providersData} />
      </div>
    );
  }

  if (shouldRenderProviderListLayout) {
    const providerCategories = Array.from(
      new Set(
        navbarFilteredProviders
          .flatMap((provider) => provider.seller_space_categories ?? [])
          .filter((cat): cat is string => Boolean(cat))
          .map((category) => category.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "")),
      ),
    )
      .filter(Boolean)
      .slice(0, 16);

    return (
      <div id="main-content" className="space-y-4 lg:space-y-5">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-gradient-to-r focus:from-amber-400 focus:to-orange-500 focus:text-slate-950 focus:font-extrabold focus:rounded-xl focus:shadow-xl focus:ring-2 focus:ring-slate-950"
        >
          Skip to main content
        </a>
        <HeroBannerShell
          storesCount={bannerMetrics.storesCount}
          productsCount={bannerMetrics.productsCount}
          servicesCount={bannerMetrics.servicesCount}
          averageRating={bannerMetrics.averageRating}
        />

        <MainAreaShell>
          <SidebarShell variant="panel" mobileOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} title="Provider Filters" icon="fa-solid fa-briefcase">
            <ServiceProvidersSidebar isOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} serviceGroups={[{ group: "All Categories", categories: providerCategories }]} embedded />
          </SidebarShell>

          <MainSectionShell
            enableUniversal
            activeType="providers"
            dataList={navbarFilteredProviders}
            cardsClassName={PROVIDER_CARD_GRID_CLASS}
            sidebarToggleLabel="Provider Filters"
            onToggleSidebar={() => setMobileSidebarOpen(true)}
            defaultItemsPerPage={20}
            getSearchText={getProviderSearchText}
            getRating={getProviderRating}
            renderCard={(provider, idx) => {
              const service_areas = (provider.serviceAreas ?? []).map((area) => area.toLowerCase());
              const providerType = service_areas.some((area) => area.includes("remote") || area.includes("global")) ? "online_service" : "local_service";
              const providerServices = getServicesForProvider(provider, catalogIndex);
              const { isHybrid, resolvedSellerType } = resolveProviderHybridStatus(provider, catalogIndex);

              return (
                <ServiceProvidersCard
                  key={provider.provider_id}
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
                  avatarText={provider.provider_name.slice(0, 2).toUpperCase()}
                  name={provider.provider_name}
                  providerType={providerType}
                  shop_type={resolvedSellerType}
                  seller_type={resolvedSellerType}
                  isHybrid={isHybrid}
                  serviceCategory={provider.seller_space_categories?.[0]?.toLowerCase().replace(/[^a-z0-9]+/g, "_")}
                  specialty={provider.tagline || provider.provider_description || provider.description}
                  rating={provider.provider_rating ?? provider.rating}
                  reviewsCount={provider.reviewsCount}
                  experience={provider.provider_experience ? `${provider.provider_experience} yrs` : (provider.stats?.yearsOfExperience ? `${provider.stats.yearsOfExperience} yrs` : undefined)}
                  years_on_platform={provider.provider_experience || provider.stats?.yearsOfExperience}
                  servicesList={providerServices}
                  servicesCount={providerServices.length}
                  services_count={providerServices.length}
                  categories={provider.seller_space_categories}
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
                  isVerified={provider.isVerified}
                  verificationLevel={provider.verificationLevel}
                  actionLabel="Visit Provider"
                />
              );
            }}
          />
        </MainAreaShell>

        <TrendingShell shopsData={shopsData} productsData={productsData} servicesData={servicesData} providersData={providersData} />
      </div>
    );
  }

  return (
    <div id="main-content" className="space-y-4 lg:space-y-5">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-gradient-to-r focus:from-amber-400 focus:to-orange-500 focus:text-slate-950 focus:font-extrabold focus:rounded-xl focus:shadow-xl focus:ring-2 focus:ring-slate-950"
      >
        Skip to main content
      </a>
      {isProductDetailView ? (
        <IndividualProductShell
          selected_product_id={(resolvedProduct as ProductData).product_id || (resolvedProduct as ProductData).id || null}
          productsData={productsData}
          shopsData={shopsData}
          onBackToListing={handleBackToListing}
          onSelectProduct={(product) => {
            if (resolvedShop) {
              const shopSlug = (resolvedShop as ShopData).shop_slug || (resolvedShop as ShopData).slug || (resolvedShop as ShopData).shop_id || (resolvedShop as ShopData).id || "";
              router.push(getShopProductDetailHref(shopSlug, product.product_slug || product.product_id || product.id || ""));
              return;
            }

            router.push(getProductDetailHref(product.product_slug || product.product_id));
          }}
        />
      ) : (
        isShopDetailView ? (
          <IndividualShopShell
            shop={resolvedShop as ShopData}
            productsData={productsData}
            onBackToBrowse={() => {
              resetViewMode();
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.back();
              } else {
                router.push("/shops");
              }
            }}
          />
        ) : isProviderDetailView ? (
          <IndividualProviderShell
            provider={resolvedProvider as ServiceProviderData}
            servicesData={servicesData}
            onBackToBrowse={() => {
              resetViewMode();
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.back();
              } else {
                router.push("/providers");
              }
            }}
            onSelectService={(service) => router.push(getServiceDetailHref(service.service_id))}
          />
        ) : (
          <>
            <HeroBannerShell
              storesCount={bannerMetrics.storesCount}
              productsCount={bannerMetrics.productsCount}
              servicesCount={bannerMetrics.servicesCount}
              averageRating={bannerMetrics.averageRating}
            />

            <MainAreaShell>
              {sidebar ? (
                <SidebarShell variant="panel" mobileOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} title="Filters" icon="fa-solid fa-sliders">
                  {sidebar}
                </SidebarShell>
              ) : null}

              <MainSectionShell
                mainColSpanClassName={sidebar ? "lg:col-span-10" : "lg:col-span-12"}
                cardsClassName={cardsClassName ?? (selectedCategory === "shops" ? SHOP_CARD_GRID_CLASS : selectedCategory === "providers" ? PROVIDER_CARD_GRID_CLASS : selectedCategory === "products" ? PRODUCT_CARD_GRID_CLASS : selectedCategory === "services" ? SERVICE_CARD_GRID_CLASS : undefined)}
              >
                {children}
              </MainSectionShell>
            </MainAreaShell>
          </>
        )
      )}

      <TrendingShell shopsData={shopsData} productsData={productsData} servicesData={servicesData} providersData={providersData}>{trending}</TrendingShell>
    </div>
  );
});
