"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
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
import { useMarketplaceCategory } from "@/store/marketplaceCategoryContext";
import type { MarketplaceViewMode } from "@/store/marketplaceCategoryContext";
import type { ServiceProviderData } from "@/types/provider";
import type { ShopData } from "@/types/shop";
import { getProductDetailHref, getProviderDetailHref, getServiceDetailHref, getShopDetailHref, getShopProductDetailHref } from "@/utils/detailRoutes";
import { filterProductsForNavbarCategory, filterProvidersForNavbarCategory, filterServicesForNavbarCategory, filterShopsForNavbarCategory } from "@/utils/navbarCategoryFilter";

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
}

const logoBgPalette = ["bg-indigo-600", "bg-emerald-600", "bg-rose-600", "bg-amber-600", "bg-cyan-600", "bg-violet-600"];

const categoryKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

export function MainSiteShell({ sidebar, trending, children, shopsData, providersData, productsData, servicesData, selectedShop, selectedProvider, selectedProduct, selectedService, cardsClassName }: MainSiteShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [servicesSearchQuery, setServicesSearchQuery] = useState("");
  const [servicesActiveCategory, setServicesActiveCategory] = useState("all");
  const [servicesSortBy, setServicesSortBy] = useState("relevance");
  const [servicesMinRating, setServicesMinRating] = useState(0);
  const [servicesPriceRange, setServicesPriceRange] = useState<[number, number]>([0, 5000]);
  const [servicesAvailableOnly, setServicesAvailableOnly] = useState(false);
  const [servicesPopularOnly, setServicesPopularOnly] = useState(false);
  const [servicesSelectedLocations, setServicesSelectedLocations] = useState<string[]>([]);
  const { selectedCategory, selectedNavbarCategories, viewMode, selectedEntity, selectedProductId, selectedServiceId } = useMarketplaceCategory();
  const router = useRouter();
  const pathname = usePathname() ?? "";

  const shopRouteMatch = pathname.match(/^\/shop\/([^/]+)(?:\/([^/]+))?\/?$/);
  const productRouteMatch = pathname.match(/^\/product\/([^/]+)\/?$/);
  const serviceRouteMatch = pathname.match(/^\/service\/([^/]+)\/?$/);
  const routeShopSlug = shopRouteMatch?.[1] ?? null;
  const routeProductId = shopRouteMatch?.[2] ?? null;
  const routeStandaloneProductId = productRouteMatch?.[1] ?? null;
  const routeStandaloneServiceId = serviceRouteMatch?.[1] ?? null;
  const isShopDetailRoute = pathname.startsWith("/shop/");
  const isShopProductRoute = Boolean(routeShopSlug && routeProductId);
  const isProviderDetailRoute = pathname.startsWith("/provider/");
  const isStandaloneProductRoute = Boolean(routeStandaloneProductId);
  const isStandaloneServiceRoute = Boolean(routeStandaloneServiceId);
  const isShopListRoute = pathname === "/" || pathname === "/shops";
  const isProductListRoute = pathname === "/" || pathname === "/products";
  const isServiceListRoute = pathname === "/" || pathname === "/services";
  const isProviderListRoute = pathname === "/" || pathname === "/providers";

  const detailMode: MarketplaceViewMode = isShopProductRoute || isStandaloneProductRoute ? "productDetail" : isStandaloneServiceRoute ? "serviceDetail" : isShopDetailRoute ? "shopDetail" : isProviderDetailRoute ? "providerDetail" : viewMode;
  const resolvedShop = selectedShop ?? (selectedEntity?.type === "shop" ? selectedEntity.data : undefined);
  const resolvedProvider = selectedProvider ?? (selectedEntity?.type === "provider" ? selectedEntity.data : undefined);
  const resolvedService = selectedService ?? (selectedEntity?.type === "service" ? selectedEntity.data : undefined) ?? (servicesData ?? []).find((service) => service.id === selectedServiceId || service.slug === routeStandaloneServiceId);
  const targetResolvedShopId = selectedShop ? (selectedShop.shop_id || selectedShop.id || (selectedShop as { shopId?: string }).shopId) : null;
  const routeScopedProduct = isShopProductRoute && selectedShop && routeProductId
    ? (productsData ?? []).find((product) => {
        const matchesId = (product.product_id === routeProductId || product.id === routeProductId || product.product_slug === routeProductId || product.slug === routeProductId);
        const pShopId = product.shop_id || product.shopId;
        const matchesShop = Boolean(targetResolvedShopId && pShopId && String(pShopId).toLowerCase() === String(targetResolvedShopId).toLowerCase());
        const matchesSeller = Boolean(selectedShop.seller_id && product.seller_id && String(product.seller_id).toLowerCase() === String(selectedShop.seller_id).toLowerCase());
        return matchesId && (matchesShop || matchesSeller);
      })
    : undefined;
  const resolvedProduct = routeScopedProduct
    ?? selectedProduct
    ?? (selectedEntity?.type === "product" ? selectedEntity.data : undefined)
    ?? (productsData ?? []).find((product) => product.product_id === selectedProductId || product.id === selectedProductId || product.product_slug === routeStandaloneProductId || product.slug === routeStandaloneProductId);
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

  const shopById = useMemo(
    () => new Map((shopsData ?? []).map((shop) => [shop.shop_id, shop])),
    [shopsData],
  );

  const providerById = useMemo(
    () => new Map((providersData ?? []).map((provider) => [provider.provider_id, provider])),
    [providersData],
  );

  const formatMoney = (value: number, currency: string) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);

  const handleBackToListing = () => {
    if (isStandaloneProductRoute) {
      router.push("/products");
      return;
    }

    if (isStandaloneServiceRoute) {
      router.push("/services");
      return;
    }

    if (isShopProductRoute && routeShopSlug) {
      router.push(getShopDetailHref(routeShopSlug));
      return;
    }

    router.push("/");
  };

  if (shouldRenderShopListLayout) {
    const shopCategories = Array.from(new Set(navbarFilteredShops.flatMap((shop) => shop.categories))).slice(0, 10);

    return (
      <div className="space-y-4 lg:space-y-5">
        <HeroBannerShell />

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
            getSearchText={(shop) => `${shop.shop_name} ${shop.shop_description || shop.description} ${shop.tagline} ${shop.categories.join(" ")} ${shop.tags.map((tag) => tag.name).join(" ")}`}
            getRating={(shop) => shop.rating}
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
                shopId={shop.shop_id}
                slug={shop.shop_slug || shop.shop_id}
                bannerImage={shop.shop_banner_url || shop.media.bannerImage}
                logoImage={shop.shop_logo_url || shop.media.logoImage}
                logoBg={logoBgPalette[idx % logoBgPalette.length]}
                logoText={shop.shop_name.slice(0, 2).toUpperCase()}
                name={shop.shop_name}
                description={shop.shop_description || shop.description}
                tagline={shop.tagline}
                status={shop.status}
                rating={shop.rating}
                reviewsCount={shop.reviewsCount}
                productsCount={shop.stats?.productsCount ?? (productsData ?? []).filter((p) => (p.shop_id && p.shop_id === shop.shop_id) || (p.seller_id && p.seller_id === shop.seller_id)).length}
                followersCount={shop.followersCount}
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
    const productCategories = Array.from(new Set(navbarFilteredProducts.map((product) => product.category))).slice(0, 12);

    return (
      <div className="space-y-4 lg:space-y-5">
        <HeroBannerShell />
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
            getSearchText={(product) => `${product.product_name} ${product.brand} ${product.category} ${product.subCategory} ${product.product_description} ${product.tags.join(" ")}`}
            getRating={(product) => product.rating}
            getPrice={(product) => (product.product_discount_price > 0 ? product.product_discount_price : product.product_price)}
            renderCard={(product, idx) => {
              const hasDiscount = product.product_discount_price > 0 && product.product_discount_price < product.product_price;
              const shippingText = product.shipping.freeShipping ? `Free shipping · ${product.shipping.estimatedDays} days` : `$4.99 shipping · ${product.shipping.estimatedDays} days`;
              const stockText = product.stock.inStock ? `${product.stock.quantity} left` : "Out of stock";
              const productShop = shopById.get(product.shop_id);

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
                  logoImage={productShop?.shop_logo_url || productShop?.media.logoImage}
                  discountBadge={hasDiscount ? `${product.pricing.discountPercent}% OFF` : undefined}
                  storeName={productShop?.shop_name ?? productShop?.name ?? product.brand}
                  title={product.product_name}
                  rating={product.rating}
                  reviewsCount={product.reviewsCount}
                  soldCount={product.soldCount}
                  price={formatMoney(hasDiscount ? product.product_discount_price : product.product_price, product.pricing.currency)}
                  oldPrice={hasDiscount ? formatMoney(product.product_price, product.pricing.currency) : undefined}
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
    const serviceLocations = Array.from(new Set(navbarFilteredServices.flatMap((service) => service.serviceAreas))).slice(0, 24);

    const filteredServices = navbarFilteredServices.filter((service) => {
      if (servicesActiveCategory !== "all" && categoryKey(service.category) !== servicesActiveCategory) {
        return false;
      }

      if (servicesSearchQuery) {
        const q = servicesSearchQuery.toLowerCase();
        const haystack = `${service.name} ${service.description} ${service.tags.join(" ")} ${service.subCategory} ${service.category}`.toLowerCase();
        if (!haystack.includes(q)) {
          return false;
        }
      }

      if (servicesMinRating > 0 && service.rating < servicesMinRating) {
        return false;
      }

      if (service.pricing.basePrice < servicesPriceRange[0] || service.pricing.basePrice > servicesPriceRange[1]) {
        return false;
      }

      if (servicesAvailableOnly && service.status !== "active") {
        return false;
      }

      if (servicesPopularOnly && service.bookingCount < 1000) {
        return false;
      }

      if (servicesSelectedLocations.length > 0 && !service.serviceAreas.some((area) => servicesSelectedLocations.includes(area))) {
        return false;
      }

      return true;
    });

    const sortedServices = [...filteredServices].sort((a, b) => {
      if (servicesSortBy === "price_low_high") {
        return a.pricing.basePrice - b.pricing.basePrice;
      }

      if (servicesSortBy === "price_high_low") {
        return b.pricing.basePrice - a.pricing.basePrice;
      }

      if (servicesSortBy === "rating_high") {
        return b.rating - a.rating;
      }

      return b.bookingCount - a.bookingCount;
    });

    return (
      <div className="space-y-4 lg:space-y-5">
        <HeroBannerShell />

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
            getSearchText={(service) => `${service.service_name} ${service.service_description} ${service.tags.join(" ")} ${service.category} ${service.subCategory}`}
            getRating={(service) => service.rating}
            getPrice={(service) => service.service_price || service.pricing.basePrice}
            renderCard={(service) => {
              const serviceProvider = providerById.get(service.provider_id);

              return (
                <ServicesCard
                  key={service.service_id}
                  service_id={service.service_id}
                  provider_id={service.provider_id}
                  seller_id={service.seller_id}
                  service_name={service.service_name}
                  service_description={service.service_description}
                  service_price={service.service_price || service.pricing.basePrice}
                  service_images={service.service_images}
                  provider_name={serviceProvider?.provider_name ?? serviceProvider?.name ?? `Provider ${service.provider_id.replace("provider_", "#")}`}
                  provider_logo_url={serviceProvider?.provider_logo_url || serviceProvider?.media?.logoImage || serviceProvider?.provider?.avatar}
                  href={getServiceDetailHref(service.service_id)}
                  actionLabel="View Service"
                  serviceTitle={service.service_name}
                  serviceCategory={categoryKey(service.category)}
                  description={service.service_description}
                  price={service.service_price || service.pricing.basePrice}
                  currency={service.pricing.currency}
                  priceUnit={service.pricing.type === "hourly" ? "/hr" : "start"}
                  duration={`${Math.max(1, Math.round(service.duration.estimatedMinutes / 60))}h`}
                  rating={service.rating}
                  reviewsCount={service.reviewsCount}
                  image={service.service_images?.[0] || service.media.thumbnail}
                  providerName={serviceProvider?.provider_name ?? serviceProvider?.name ?? `Provider ${service.provider_id.replace("provider_", "#")}`}
                  providerAvatarImage={serviceProvider?.provider_logo_url || serviceProvider?.media.logoImage || serviceProvider?.provider?.avatar}
                  tags={service.tags.slice(0, 3).map((tag) => ({ name: tag, color: "indigo" }))}
                  isPopular={service.bookingCount >= 2000}
                  availableNow={(service.status === "active" || service.status === "published") && service.availability.timeSlots.length > 0}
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
      <div className="space-y-4 lg:space-y-5">
        <IndividualServiceShell
          selectedServiceId={(resolvedService as ServiceData | undefined)?.service_id ?? (resolvedService as ServiceData | undefined)?.id ?? selectedServiceId}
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
          .flatMap((provider) => provider.categories)
          .map((category) => category.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "")),
      ),
    )
      .filter(Boolean)
      .slice(0, 16);

    return (
      <div className="space-y-4 lg:space-y-5">
        <HeroBannerShell />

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
            getSearchText={(provider) => `${provider.provider_name} ${provider.provider_description || provider.description} ${provider.tagline || ""} ${(provider.categories ?? []).join(" ")} ${(provider.tags ?? []).map((tag) => tag.name).join(" ")}`}
            getRating={(provider) => provider.provider_rating ?? provider.rating ?? 0}
            renderCard={(provider, idx) => {
              const service_areas = (provider.serviceAreas ?? []).map((area) => area.toLowerCase());
              const providerType = service_areas.some((area) => area.includes("remote") || area.includes("global")) ? "online_service" : "local_service";
              const providerServices = (servicesData ?? []).filter(
                (s) => s.provider_id === provider.provider_id || (provider.seller_id && s.seller_id === provider.seller_id)
              );
              // Analyze seller information to accurately determine SERVICE_SELLER vs HYBRID_SELLER
              const sellerId = provider.seller_id || provider.sellerId;
              const hasProducts = (productsData ?? []).some(
                (p) => (sellerId && p.seller_id === sellerId) || p.shop_id === provider.provider_id
              );
              const hasShop = (shopsData ?? []).some(
                (sh) => (sellerId && sh.seller_id === sellerId) || sh.shop_id === provider.provider_id
              );
              const isHybrid =
                Boolean(hasProducts || hasShop) ||
                Boolean(provider.shop_type?.toLowerCase().includes("hybrid")) ||
                Boolean(provider.shopType?.toLowerCase().includes("hybrid")) ||
                Boolean(provider.seller_type?.toLowerCase().includes("hybrid")) ||
                Boolean(provider.sellerType?.toLowerCase().includes("hybrid")) ||
                Boolean(provider.business?.type?.toLowerCase().includes("hybrid")) ||
                Boolean(provider.provider?.role?.toLowerCase().includes("hybrid"));
              const resolvedSellerType = isHybrid ? "HYBRID_SELLER" : "SERVICE_SELLER";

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
                  providerId={provider.provider_id}
                  slug={provider.slug || provider.provider_id}
                  bannerImage={provider.provider_banner_url || provider.media.bannerImage}
                  avatarImage={provider.provider_logo_url || provider.media.logoImage || provider.provider?.avatar}
                  avatarBg={logoBgPalette[idx % logoBgPalette.length]}
                  avatarText={provider.provider_name.slice(0, 2).toUpperCase()}
                  name={provider.provider_name}
                  providerType={providerType}
                  shop_type={resolvedSellerType}
                  seller_type={resolvedSellerType}
                  isHybrid={isHybrid}
                  serviceCategory={provider.categories[0]?.toLowerCase().replace(/[^a-z0-9]+/g, "_")}
                  specialty={provider.tagline || provider.provider_description || provider.description}
                  rating={provider.provider_rating ?? provider.rating}
                  reviewsCount={provider.reviewsCount}
                  experience={provider.provider_experience ? `${provider.provider_experience} yrs` : (provider.stats?.yearsOfExperience ? `${provider.stats.yearsOfExperience} yrs` : undefined)}
                  years_on_platform={provider.provider_experience || provider.stats?.yearsOfExperience}
                  servicesList={providerServices}
                  servicesCount={providerServices.length}
                  services_count={providerServices.length}
                  categories={provider.categories}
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
    <div className="space-y-4 lg:space-y-5">
      {isProductDetailView ? (
        <IndividualProductShell
          selectedProductId={(resolvedProduct as ProductData).product_id}
          productsData={productsData}
          shopsData={shopsData}
          onBackToListing={handleBackToListing}
          onSelectProduct={(product) => {
            if (resolvedShop) {
              router.push(getShopProductDetailHref((resolvedShop as ShopData).shop_slug || (resolvedShop as ShopData).slug, product.product_slug || product.product_id));
              return;
            }

            router.push(getProductDetailHref(product.product_slug || product.product_id));
          }}
        />
      ) : (
        isShopDetailView ? (
          <IndividualShopShell shop={resolvedShop as ShopData} productsData={productsData} onBackToBrowse={() => router.push("/shops")} />
        ) : isProviderDetailView ? (
          <IndividualProviderShell provider={resolvedProvider as ServiceProviderData} servicesData={servicesData} onBackToBrowse={() => router.push("/providers")} onSelectService={(service) => router.push(getServiceDetailHref(service.service_id))} />
        ) : (
          <>
            <HeroBannerShell />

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
}
