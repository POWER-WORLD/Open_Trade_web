import { NextResponse } from "next/server";
import { getAllShops } from "@/lib/shopData";
import { getAllProducts } from "@/lib/productData";
import { getAllServices } from "@/lib/serviceData";
import { getAllProviders } from "@/lib/providerData";
import { calculateHeroMetrics } from "@/features/home/utils/heroMetrics";
import {
  resolveShopCategoryCounts,
  resolveProductCategoryCounts,
  resolveServiceCategoryCounts,
  resolveServiceProviderCategoryCounts,
} from "@/components/layout/navbar/navbarCategoryData";

export async function GET() {
  try {
    const [shops, products, services, providers] = await Promise.all([
      getAllShops().catch(() => []),
      getAllProducts().catch(() => []),
      getAllServices().catch(() => []),
      getAllProviders().catch(() => []),
    ]);

    const metrics = calculateHeroMetrics({
      shopsData: shops,
      productsData: products,
      servicesData: services,
      providersData: providers,
    });

    return NextResponse.json({
      success: true,
      message: "Categories and marketplace metrics fetched successfully.",
      data: {
        total_shops: metrics.storesCount,
        total_products: metrics.productsCount,
        total_services: metrics.servicesCount,
        average_rating: metrics.averageRating,
        shopCounts: resolveShopCategoryCounts(shops),
        productCounts: resolveProductCategoryCounts(products),
        serviceCounts: resolveServiceCategoryCounts(services),
        providerCounts: resolveServiceProviderCategoryCounts(providers),
      },
    });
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
          shopCounts: resolveShopCategoryCounts([]),
          productCounts: resolveProductCategoryCounts([]),
          serviceCounts: resolveServiceCategoryCounts([]),
          providerCounts: resolveServiceProviderCategoryCounts([]),
        },
      },
      { status: 500 },
    );
  }
}

