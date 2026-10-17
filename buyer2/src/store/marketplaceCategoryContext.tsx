"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { ProductData } from "@/types/product";
import type { ServiceProviderData } from "@/types/provider";
import type { ServiceData } from "@/types/service";
import type { ShopData } from "@/types/shop";

export type MarketplaceCategory = "shops" | "services" | "products" | "providers";
export type MarketplaceViewMode = "default" | "shopDetail" | "providerDetail" | "productDetail" | "serviceDetail";
export type MarketplaceActiveView = "default" | "shop_detail" | "provider_detail" | "product_detail" | "service_detail";
export type MarketplaceNavbarView = "shops" | "products" | "serviceProviders" | "allServices";
export type MarketplaceNavbarCategorySelection = Record<MarketplaceNavbarView, string>;

export type MarketplaceSelectedEntity =
  | { type: "shop"; data: ShopData }
  | { type: "provider"; data: ServiceProviderData }
  | { type: "product"; data: ProductData }
  | { type: "service"; data: ServiceData }
  | null;

type MarketplaceCategoryContextValue = {
  selectedCategory: MarketplaceCategory;
  setSelectedCategory: (category: MarketplaceCategory) => void;
  selectedNavbarCategories: MarketplaceNavbarCategorySelection;
  setSelectedNavbarCategory: (view: MarketplaceNavbarView, category: string) => void;
  viewMode: MarketplaceViewMode;
  activeView: MarketplaceActiveView;
  selectedEntity: MarketplaceSelectedEntity;
  selectedShopId: string | null;
  selectedProviderId: string | null;
  selectedProductId: string | null;
  selectedServiceId: string | null;
  selectedProductData: ProductData | null;
  selectedServiceData: ServiceData | null;
  setShopDetailView: (shop: ShopData) => void;
  setProviderDetailView: (provider: ServiceProviderData) => void;
  setProductDetailView: (product: ProductData) => void;
  setServiceDetailView: (service: ServiceData) => void;
  resetViewMode: () => void;
};

const MarketplaceCategoryContext = createContext<MarketplaceCategoryContextValue | undefined>(undefined);

export function MarketplaceCategoryProvider({ children }: { children: ReactNode }) {
  const [selectedCategory, setSelectedCategory] = useState<MarketplaceCategory>("shops");
  const [selectedNavbarCategories, setSelectedNavbarCategories] = useState<MarketplaceNavbarCategorySelection>({
    shops: "All",
    products: "All",
    serviceProviders: "All",
    allServices: "All",
  });
  const [viewMode, setViewMode] = useState<MarketplaceViewMode>("default");
  const [selectedEntity, setSelectedEntity] = useState<MarketplaceSelectedEntity>(null);

  const setSelectedNavbarCategory = useCallback((view: MarketplaceNavbarView, category: string) => {
    setSelectedNavbarCategories((previous) => ({
      ...previous,
      [view]: category,
    }));
  }, []);

  const setShopDetailView = useCallback((shop: ShopData) => {
    setViewMode("shopDetail");
    setSelectedEntity({ type: "shop", data: shop });
  }, []);

  const setProviderDetailView = useCallback((provider: ServiceProviderData) => {
    setViewMode("providerDetail");
    setSelectedEntity({ type: "provider", data: provider });
  }, []);

  const setProductDetailView = useCallback((product: ProductData) => {
    setViewMode("productDetail");
    setSelectedEntity({ type: "product", data: product });
  }, []);

  const setServiceDetailView = useCallback((service: ServiceData) => {
    setViewMode("serviceDetail");
    setSelectedEntity({ type: "service", data: service });
  }, []);

  const resetViewMode = useCallback(() => {
    setViewMode("default");
    setSelectedEntity(null);
  }, []);

  const activeView: MarketplaceActiveView =
    viewMode === "shopDetail"
      ? "shop_detail"
      : viewMode === "providerDetail"
        ? "provider_detail"
        : viewMode === "productDetail"
          ? "product_detail"
          : viewMode === "serviceDetail"
            ? "service_detail"
            : "default";
  const selectedShopId = selectedEntity?.type === "shop" ? (selectedEntity.data.id || selectedEntity.data.shop_id || null) : selectedEntity?.type === "product" ? (selectedEntity.data.shopId || selectedEntity.data.shop_id || null) : null;
  const selectedProviderId = selectedEntity?.type === "provider" ? (selectedEntity.data.id || selectedEntity.data.provider_id || null) : selectedEntity?.type === "service" ? (selectedEntity.data.providerId || selectedEntity.data.provider_id || null) : null;
  const selectedProductId = selectedEntity?.type === "product" ? (selectedEntity.data.id || selectedEntity.data.product_id || null) : null;
  const selectedServiceId = selectedEntity?.type === "service" ? (selectedEntity.data.id || selectedEntity.data.service_id || null) : null;
  const selectedProductData = selectedEntity?.type === "product" ? selectedEntity.data : null;
  const selectedServiceData = selectedEntity?.type === "service" ? selectedEntity.data : null;

  const value = useMemo(
    () => ({
      selectedCategory,
      setSelectedCategory,
      selectedNavbarCategories,
      setSelectedNavbarCategory,
      viewMode,
      activeView,
      selectedEntity,
      selectedShopId,
      selectedProviderId,
      selectedProductId,
      selectedServiceId,
      selectedProductData,
      selectedServiceData,
      setShopDetailView,
      setProviderDetailView,
      setProductDetailView,
      setServiceDetailView,
      resetViewMode,
    }),
    [
      selectedCategory,
      selectedNavbarCategories,
      setSelectedNavbarCategory,
      viewMode,
      activeView,
      selectedEntity,
      selectedShopId,
      selectedProviderId,
      selectedProductId,
      selectedServiceId,
      selectedProductData,
      selectedServiceData,
      setShopDetailView,
      setProviderDetailView,
      setProductDetailView,
      setServiceDetailView,
      resetViewMode,
    ],
  );

  return <MarketplaceCategoryContext.Provider value={value}>{children}</MarketplaceCategoryContext.Provider>;
}

export function useMarketplaceCategory() {
  const context = useContext(MarketplaceCategoryContext);

  if (!context) {
    throw new Error("useMarketplaceCategory must be used within MarketplaceCategoryProvider");
  }

  return context;
}
