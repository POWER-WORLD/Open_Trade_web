"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { ProductData } from "@/types/product";
import type { ServiceProviderData } from "@/types/provider";
import type { ServiceData } from "@/types/service";
import type { ShopData } from "@/types/shop";
import {
  resolveShopCategoryCounts,
  resolveProductCategoryCounts,
  resolveServiceCategoryCounts,
  resolveServiceProviderCategoryCounts,
} from "@/components/layout/navbar/navbarCategoryData";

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

export type MarketplaceCatalogData = {
  shops?: ShopData[];
  products?: ProductData[];
  services?: ServiceData[];
  providers?: ServiceProviderData[];
};

export type MarketplaceCatalogCounts = {
  shops: Record<string, number>;
  products: Record<string, number>;
  allServices: Record<string, number>;
  serviceProviders: Record<string, number>;
};

export type MarketplaceCategoryState = {
  selectedCategory: MarketplaceCategory;
  selectedNavbarCategories: MarketplaceNavbarCategorySelection;
  viewMode: MarketplaceViewMode;
  activeView: MarketplaceActiveView;
  selectedEntity: MarketplaceSelectedEntity;
  selected_shop_id: string | null;
  selected_provider_id: string | null;
  selected_product_id: string | null;
  selected_service_id: string | null;
  selectedProductData: ProductData | null;
  selectedServiceData: ServiceData | null;
};

export type MarketplaceCategoryDispatch = {
  setSelectedCategory: (category: MarketplaceCategory) => void;
  setSelectedNavbarCategory: (view: MarketplaceNavbarView, category: string) => void;
  setShopDetailView: (shop: ShopData) => void;
  setProviderDetailView: (provider: ServiceProviderData) => void;
  setProductDetailView: (product: ProductData) => void;
  setServiceDetailView: (service: ServiceData) => void;
  resetViewMode: () => void;
};

export type MarketplaceCatalogContextValue = {
  catalogData: MarketplaceCatalogData;
  catalogCounts: MarketplaceCatalogCounts;
  setCatalogData: (data: MarketplaceCatalogData | ((prev: MarketplaceCatalogData) => MarketplaceCatalogData)) => void;
  setCatalogCounts: (counts: Partial<MarketplaceCatalogCounts>) => void;
};

export type MarketplaceCategoryContextValue = MarketplaceCategoryState & MarketplaceCategoryDispatch;

const MarketplaceStateContext = createContext<MarketplaceCategoryState | undefined>(undefined);
const MarketplaceDispatchContext = createContext<MarketplaceCategoryDispatch | undefined>(undefined);
const MarketplaceCategoryContext = createContext<MarketplaceCategoryContextValue | undefined>(undefined);
const MarketplaceCatalogContext = createContext<MarketplaceCatalogContextValue | undefined>(undefined);

export function MarketplaceCategoryProvider({ children }: { children: ReactNode }) {
  const [selectedCategory, setSelectedCategoryState] = useState<MarketplaceCategory>("shops");
  const [selectedNavbarCategories, setSelectedNavbarCategories] = useState<MarketplaceNavbarCategorySelection>({
    shops: "All",
    products: "All",
    serviceProviders: "All",
    allServices: "All",
  });
  const [viewMode, setViewMode] = useState<MarketplaceViewMode>("default");
  const [selectedEntity, setSelectedEntity] = useState<MarketplaceSelectedEntity>(null);
  const [catalogData, setCatalogDataState] = useState<MarketplaceCatalogData>({});
  const [overrideCatalogCounts, setOverrideCatalogCounts] = useState<Partial<MarketplaceCatalogCounts>>({});

  const setCatalogData = useCallback(
    (data: MarketplaceCatalogData | ((prev: MarketplaceCatalogData) => MarketplaceCatalogData)) => {
      setCatalogDataState((prev) => (typeof data === "function" ? data(prev) : data));
    },
    [],
  );

  const setCatalogCounts = useCallback((counts: Partial<MarketplaceCatalogCounts>) => {
    setOverrideCatalogCounts((prev) => ({ ...prev, ...counts }));
  }, []);

  const computedCatalogCounts = useMemo<MarketplaceCatalogCounts>(() => {
    return {
      shops:
        overrideCatalogCounts.shops ??
        resolveShopCategoryCounts(catalogData.shops ?? []),
      products:
        overrideCatalogCounts.products ??
        resolveProductCategoryCounts(catalogData.products ?? []),
      allServices:
        overrideCatalogCounts.allServices ??
        resolveServiceCategoryCounts(catalogData.services ?? []),
      serviceProviders:
        overrideCatalogCounts.serviceProviders ??
        resolveServiceProviderCategoryCounts(catalogData.providers ?? []),
    };
  }, [catalogData, overrideCatalogCounts]);

  const setSelectedCategory = useCallback((category: MarketplaceCategory) => {
    setSelectedCategoryState((previous) => (previous === category ? previous : category));
  }, []);

  const setSelectedNavbarCategory = useCallback((view: MarketplaceNavbarView, category: string) => {
    setSelectedNavbarCategories((previous) => {
      if (previous[view] === category) {
        return previous;
      }
      return {
        ...previous,
        [view]: category,
      };
    });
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
    setViewMode((previous) => (previous === "default" ? previous : "default"));
    setSelectedEntity((previous) => (previous === null ? previous : null));
  }, []);

  const activeView: MarketplaceActiveView = useMemo(() => {
    switch (viewMode) {
      case "shopDetail":
        return "shop_detail";
      case "providerDetail":
        return "provider_detail";
      case "productDetail":
        return "product_detail";
      case "serviceDetail":
        return "service_detail";
      default:
        return "default";
    }
  }, [viewMode]);

  const {
    selected_shop_id,
    selected_provider_id,
    selected_product_id,
    selected_service_id,
    selectedProductData,
    selectedServiceData,
  } = useMemo(() => {
    if (!selectedEntity) {
      return {
        selected_shop_id: null,
        selected_provider_id: null,
        selected_product_id: null,
        selected_service_id: null,
        selectedProductData: null,
        selectedServiceData: null,
      };
    }

    const shopId =
      selectedEntity.type === "shop"
        ? (selectedEntity.data.shop_id || selectedEntity.data.id || null)
        : selectedEntity.type === "product"
          ? (selectedEntity.data.shop_id || null)
          : null;

    const providerId =
      selectedEntity.type === "provider"
        ? (selectedEntity.data.provider_id || selectedEntity.data.id || null)
        : selectedEntity.type === "service"
          ? (selectedEntity.data.provider_id || null)
          : null;

    const productId =
      selectedEntity.type === "product"
        ? (selectedEntity.data.id || selectedEntity.data.product_id || null)
        : null;

    const serviceId =
      selectedEntity.type === "service"
        ? (selectedEntity.data.id || selectedEntity.data.service_id || null)
        : null;

    return {
      selected_shop_id: shopId,
      selected_provider_id: providerId,
      selected_product_id: productId,
      selected_service_id: serviceId,
      selectedProductData: selectedEntity.type === "product" ? selectedEntity.data : null,
      selectedServiceData: selectedEntity.type === "service" ? selectedEntity.data : null,
    };
  }, [selectedEntity]);

  const dispatchValue: MarketplaceCategoryDispatch = useMemo(
    () => ({
      setSelectedCategory,
      setSelectedNavbarCategory,
      setShopDetailView,
      setProviderDetailView,
      setProductDetailView,
      setServiceDetailView,
      resetViewMode,
    }),
    [
      setSelectedCategory,
      setSelectedNavbarCategory,
      setShopDetailView,
      setProviderDetailView,
      setProductDetailView,
      setServiceDetailView,
      resetViewMode,
    ],
  );

  const stateValue: MarketplaceCategoryState = useMemo(
    () => ({
      selectedCategory,
      selectedNavbarCategories,
      viewMode,
      activeView,
      selectedEntity,
      selected_shop_id,
      selected_provider_id,
      selected_product_id,
      selected_service_id,
      selectedProductData,
      selectedServiceData,
    }),
    [
      selectedCategory,
      selectedNavbarCategories,
      viewMode,
      activeView,
      selectedEntity,
      selected_shop_id,
      selected_provider_id,
      selected_product_id,
      selected_service_id,
      selectedProductData,
      selectedServiceData,
    ],
  );

  const combinedValue: MarketplaceCategoryContextValue = useMemo(
    () => ({
      ...stateValue,
      ...dispatchValue,
    }),
    [stateValue, dispatchValue],
  );

  const catalogValue: MarketplaceCatalogContextValue = useMemo(
    () => ({
      catalogData,
      catalogCounts: computedCatalogCounts,
      setCatalogData,
      setCatalogCounts,
    }),
    [catalogData, computedCatalogCounts, setCatalogData, setCatalogCounts],
  );

  return (
    <MarketplaceDispatchContext.Provider value={dispatchValue}>
      <MarketplaceStateContext.Provider value={stateValue}>
        <MarketplaceCategoryContext.Provider value={combinedValue}>
          <MarketplaceCatalogContext.Provider value={catalogValue}>
            {children}
          </MarketplaceCatalogContext.Provider>
        </MarketplaceCategoryContext.Provider>
      </MarketplaceStateContext.Provider>
    </MarketplaceDispatchContext.Provider>
  );
}

export function useMarketplaceState(): MarketplaceCategoryState {
  const context = useContext(MarketplaceStateContext);

  if (!context) {
    throw new Error("useMarketplaceState must be used within MarketplaceCategoryProvider");
  }

  return context;
}

export function useMarketplaceDispatch(): MarketplaceCategoryDispatch {
  const context = useContext(MarketplaceDispatchContext);

  if (!context) {
    throw new Error("useMarketplaceDispatch must be used within MarketplaceCategoryProvider");
  }

  return context;
}

export function useMarketplaceCategory(): MarketplaceCategoryContextValue {
  const context = useContext(MarketplaceCategoryContext);

  if (!context) {
    throw new Error("useMarketplaceCategory must be used within MarketplaceCategoryProvider");
  }

  return context;
}

export function useMarketplaceCategorySafe(): MarketplaceCategoryContextValue | null {
  const context = useContext(MarketplaceCategoryContext);
  return context ?? null;
}

export function useMarketplaceCatalog(): MarketplaceCatalogContextValue {
  const context = useContext(MarketplaceCatalogContext);

  if (!context) {
    throw new Error("useMarketplaceCatalog must be used within MarketplaceCategoryProvider");
  }

  return context;
}

export function useMarketplaceCatalogSafe(): MarketplaceCatalogContextValue | null {
  const context = useContext(MarketplaceCatalogContext);
  return context ?? null;
}
