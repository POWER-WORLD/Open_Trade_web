import { NextResponse } from "next/server";
import { getMarketplaceApiBaseUrl } from "@/lib/marketplaceApi";
import { getShopsPage } from "@/lib/shopData";
import { getProductsPage } from "@/lib/productData";
import { getServicesPage } from "@/lib/serviceData";
import { getProvidersPage } from "@/lib/providerData";
import { calculateHeroMetrics } from "@/features/home/utils/heroMetrics";
import {
  resolveShopCategoriesCounts,
  resolveProductCategoriesCounts,
  resolveServiceCategoriesCounts,
  resolveServiceProviderCategoriesCounts,
} from "@/components/layout/navbar/navbarCategoriesData";

const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
};

export async function GET() {
  try {
    const baseUrl = getMarketplaceApiBaseUrl();

    // Primary: query lightweight backend /categories directly when available
    try {
      const upstream = await fetch(`${baseUrl}/categories`, {
        next: { revalidate: 60, tags: ["marketplace", "categories"] },
      });
      if (upstream.ok) {
        const payload = await upstream.json();
        const data = payload?.data ?? payload;
        if (data && typeof data === "object" && data.shopCounts && data.productCounts) {
          return NextResponse.json(
            {
              success: true,
              message: "Categories and marketplace metrics fetched successfully.",
              data: {
                total_shops: Number(data.total_shops ?? 0),
                total_products: Number(data.total_products ?? 0),
                total_services: Number(data.total_services ?? 0),
                average_rating: Number(data.average_rating ?? 0),
                shopCounts: data.shopCounts,
                productCounts: data.productCounts,
                serviceCounts: data.serviceCounts ?? resolveServiceCategoriesCounts([]),
                providerCounts: data.providerCounts ?? resolveServiceProviderCategoriesCounts([]),
              },
            },
            { headers: CACHE_HEADERS },
          );
        }
      }
    } catch {
      // Fall through to bounded compact aggregation
    }

    const [shopsPage, productsPage, servicesPage, providersPage] = await Promise.all([
      getShopsPage({ limit: 150, compact: true }).catch(() => ({ items: [], total: 0, page: 1, limit: 150, totalPages: 1 })),
      getProductsPage({ limit: 150, compact: true }).catch(() => ({ items: [], total: 0, page: 1, limit: 150, totalPages: 1 })),
      getServicesPage({ limit: 150, compact: true }).catch(() => ({ items: [], total: 0, page: 1, limit: 150, totalPages: 1 })),
      getProvidersPage({ limit: 150, compact: true }).catch(() => ({ items: [], total: 0, page: 1, limit: 150, totalPages: 1 })),
    ]);

    const metrics = calculateHeroMetrics({
      shopsData: shopsPage.items,
      productsData: productsPage.items,
      servicesData: servicesPage.items,
      providersData: providersPage.items,
      explicitMetrics: {
        storesCount: shopsPage.total || shopsPage.items.length,
        productsCount: productsPage.total || productsPage.items.length,
        servicesCount: servicesPage.total || servicesPage.items.length,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Categories and marketplace metrics fetched successfully.",
        data: {
          total_shops: metrics.storesCount,
          total_products: metrics.productsCount,
          total_services: metrics.servicesCount,
          average_rating: metrics.averageRating,
          shopCounts: resolveShopCategoriesCounts(shopsPage.items),
          productCounts: resolveProductCategoriesCounts(productsPage.items),
          serviceCounts: resolveServiceCategoriesCounts(servicesPage.items),
          providerCounts: resolveServiceProviderCategoriesCounts(providersPage.items),
        },
      },
      { headers: CACHE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch categories metrics.",
        data: {
          total_shops: 0,
          total_products: 0,
          total_services: 0,
          average_rating: 0,
          shopCounts: resolveShopCategoriesCounts([]),
          productCounts: resolveProductCategoriesCounts([]),
          serviceCounts: resolveServiceCategoriesCounts([]),
          providerCounts: resolveServiceProviderCategoriesCounts([]),
        },
      },
      { status: 500 },
    );
  }
}
