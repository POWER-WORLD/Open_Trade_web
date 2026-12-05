import type { ProductData } from "@/types/product";
import type { ServiceProviderData } from "@/types/provider";
import type { ServiceData } from "@/types/service";
import type { ShopData } from "@/types/shop";
import {
  filterProductsForNavbarCategories,
  filterProvidersForNavbarCategories,
  filterServicesForNavbarCategories,
  filterShopsForNavbarCategories,
} from "@/utils/navbarCategoriesFilter";

export type NavbarCategoriesItem = {
  name: string;
  icon: string;
  count?: string | null;
  bgFrom?: string;
  bgTo?: string;
  iconBg?: string;
};

export const shopCategories: NavbarCategoriesItem[] = [
  { name: "All", icon: "fa-list" },
  { name: "Clothing Stores", icon: "fa-shirt", bgFrom: "from-blue-50", bgTo: "to-blue-100", iconBg: "bg-blue-600" },
  { name: "Electronic Shops", icon: "fa-laptop", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "Grocery Stores", icon: "fa-basket-shopping", bgFrom: "from-green-50", bgTo: "to-green-100", iconBg: "bg-green-600" },
  { name: "Supermarkets", icon: "fa-cart-shopping", bgFrom: "from-teal-50", bgTo: "to-teal-100", iconBg: "bg-teal-600" },
  { name: "Bakeries", icon: "fa-bread-slice", bgFrom: "from-yellow-50", bgTo: "to-yellow-100", iconBg: "bg-yellow-600" },
  { name: "Pharmacies", icon: "fa-prescription-bottle-medical", bgFrom: "from-red-50", bgTo: "to-red-100", iconBg: "bg-red-600" },
  { name: "Hardware Stores", icon: "fa-hammer", bgFrom: "from-orange-50", bgTo: "to-orange-100", iconBg: "bg-orange-600" },
  { name: "Bookshops", icon: "fa-book", bgFrom: "from-orange-50", bgTo: "to-orange-100", iconBg: "bg-orange-600" },
  { name: "Furniture Stores", icon: "fa-couch", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "Jewellery Shops", icon: "fa-gem", bgFrom: "from-pink-50", bgTo: "to-pink-100", iconBg: "bg-pink-600" },
  { name: "Pet Shops", icon: "fa-paw", bgFrom: "from-cyan-50", bgTo: "to-cyan-100", iconBg: "bg-cyan-600" },
  { name: "Florists", icon: "fa-seedling", bgFrom: "from-emerald-50", bgTo: "to-emerald-100", iconBg: "bg-emerald-600" },
  { name: "Stationery Shops", icon: "fa-paperclip", bgFrom: "from-gray-100", bgTo: "to-gray-200", iconBg: "bg-gray-600" },
  { name: "Sports Shops", icon: "fa-dumbbell", bgFrom: "from-lime-50", bgTo: "to-lime-100", iconBg: "bg-lime-600" },
  { name: "Convenience Stores", icon: "fa-store", bgFrom: "from-rose-50", bgTo: "to-rose-100", iconBg: "bg-rose-600" },
];

export const productCategories: NavbarCategoriesItem[] = [
  { name: "All", icon: "fa-list" },
  { name: "Mobiles", icon: "fa-mobile", bgFrom: "from-blue-50", bgTo: "to-blue-100", iconBg: "bg-blue-600" },
  { name: "Laptops", icon: "fa-laptop", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "T-shirts", icon: "fa-shirt", bgFrom: "from-pink-50", bgTo: "to-pink-100", iconBg: "bg-pink-600" },
  { name: "Jeans", icon: "fa-person", bgFrom: "from-cyan-50", bgTo: "to-cyan-100", iconBg: "bg-cyan-600" },
  { name: "Refrigerators", icon: "fa-snowflake", bgFrom: "from-teal-50", bgTo: "to-teal-100", iconBg: "bg-teal-600" },
  { name: "Microwave Ovens", icon: "fa-fire-burner", bgFrom: "from-orange-50", bgTo: "to-orange-100", iconBg: "bg-orange-600" },
  { name: "Sofas", icon: "fa-couch", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "Dining Tables", icon: "fa-utensils", bgFrom: "from-red-50", bgTo: "to-red-100", iconBg: "bg-red-600" },
  { name: "Milk", icon: "fa-bottle-droplet", bgFrom: "from-blue-100", bgTo: "to-blue-200", iconBg: "bg-blue-500" },
  { name: "Bread", icon: "fa-bread-slice", bgFrom: "from-yellow-100", bgTo: "to-yellow-200", iconBg: "bg-yellow-600" },
  { name: "Shampoo", icon: "fa-pump-soap", bgFrom: "from-pink-50", bgTo: "to-pink-100", iconBg: "bg-pink-600" },
  { name: "Toothpaste", icon: "fa-tooth", bgFrom: "from-teal-100", bgTo: "to-teal-200", iconBg: "bg-teal-500" },
  { name: "Luxury Watches", icon: "fa-clock", bgFrom: "from-yellow-50", bgTo: "to-yellow-100", iconBg: "bg-yellow-600" },
  { name: "Designer Bags", icon: "fa-bag-shopping", bgFrom: "from-pink-100", bgTo: "to-pink-200", iconBg: "bg-pink-500" },
  { name: "Life Insurance", icon: "fa-shield-heart", bgFrom: "from-red-100", bgTo: "to-red-200", iconBg: "bg-red-500" },
  { name: "Fire Extinguishers", icon: "fa-fire-extinguisher", bgFrom: "from-rose-100", bgTo: "to-rose-200", iconBg: "bg-rose-600" },
];

export const serviceCategories: NavbarCategoriesItem[] = [
  { name: "All", icon: "fa-list" },
  { name: "Home Services", icon: "fa-house-chimney-crack", bgFrom: "from-teal-50", bgTo: "to-teal-100", iconBg: "bg-teal-600" },
  { name: "Personal Care", icon: "fa-spa", bgFrom: "from-pink-50", bgTo: "to-pink-100", iconBg: "bg-pink-500" },
  { name: "Salon & Spa", icon: "fa-scissors", bgFrom: "from-rose-50", bgTo: "to-rose-100", iconBg: "bg-rose-500" },
  { name: "Automotive", icon: "fa-car-wrench", bgFrom: "from-gray-100", bgTo: "to-gray-200", iconBg: "bg-gray-700" },
  { name: "Repair & Fixing", icon: "fa-screwdriver-wrench", bgFrom: "from-orange-50", bgTo: "to-orange-100", iconBg: "bg-orange-600" },
  { name: "Web Development", icon: "fa-code", bgFrom: "from-blue-50", bgTo: "to-blue-100", iconBg: "bg-blue-600" },
  { name: "App Development", icon: "fa-mobile-screen", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "Graphic Design", icon: "fa-pen-nib", bgFrom: "from-orange-50", bgTo: "to-orange-100", iconBg: "bg-orange-600" },
  { name: "Video Editing", icon: "fa-film", bgFrom: "from-fuchsia-50", bgTo: "to-fuchsia-100", iconBg: "bg-fuchsia-600" },
  { name: "Content Writing", icon: "fa-file-pen", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "SEO & Marketing", icon: "fa-chart-line", bgFrom: "from-lime-50", bgTo: "to-lime-100", iconBg: "bg-lime-600" },
  { name: "IT Support", icon: "fa-server", bgFrom: "from-cyan-50", bgTo: "to-cyan-100", iconBg: "bg-cyan-700" },
  { name: "Virtual Assistant", icon: "fa-headset", bgFrom: "from-sky-50", bgTo: "to-sky-100", iconBg: "bg-sky-600" },
  { name: "Legal", icon: "fa-scale-balanced", bgFrom: "from-slate-50", bgTo: "to-slate-100", iconBg: "bg-slate-700" },
  { name: "Accounting", icon: "fa-calculator", bgFrom: "from-emerald-50", bgTo: "to-emerald-100", iconBg: "bg-emerald-700" },
  { name: "Healthcare", icon: "fa-stethoscope", bgFrom: "from-red-50", bgTo: "to-red-100", iconBg: "bg-red-600" },
  { name: "Coaching", icon: "fa-graduation-cap", bgFrom: "from-yellow-50", bgTo: "to-yellow-100", iconBg: "bg-yellow-600" },
  { name: "Architecture", icon: "fa-drafting-compass", bgFrom: "from-stone-50", bgTo: "to-stone-100", iconBg: "bg-stone-600" },
  { name: "Consulting", icon: "fa-briefcase", bgFrom: "from-orange-50", bgTo: "to-orange-100", iconBg: "bg-orange-700" },
  { name: "Event Management", icon: "fa-calendar-star", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "Logistics", icon: "fa-truck-fast", bgFrom: "from-gray-100", bgTo: "to-gray-200", iconBg: "bg-gray-600" },
  { name: "Cloud & DevOps", icon: "fa-cloud", bgFrom: "from-blue-50", bgTo: "to-blue-100", iconBg: "bg-blue-800" },
  { name: "Recruitment", icon: "fa-users", bgFrom: "from-cyan-50", bgTo: "to-cyan-100", iconBg: "bg-cyan-600" },
  { name: "Print Shop", icon: "fa-print", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-700" },
  { name: "Restaurant", icon: "fa-utensils", bgFrom: "from-red-50", bgTo: "to-red-100", iconBg: "bg-red-500" },
];

export const serviceProviderCategories: NavbarCategoriesItem[] = [
  { name: "All", icon: "fa-list" },
  { name: "Local Services", icon: "fa-location-dot", bgFrom: "from-green-50", bgTo: "to-green-100", iconBg: "bg-green-600" },
  { name: "In-Shop Services", icon: "fa-shop", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "Online Services", icon: "fa-globe", bgFrom: "from-sky-50", bgTo: "to-sky-100", iconBg: "bg-sky-600" },
  { name: "Professionals", icon: "fa-user-tie", bgFrom: "from-blue-50", bgTo: "to-blue-100", iconBg: "bg-blue-700" },
  { name: "Freelancers", icon: "fa-laptop", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "Agencies", icon: "fa-building", bgFrom: "from-rose-50", bgTo: "to-rose-100", iconBg: "bg-rose-600" },
  { name: "Consulting Firms", icon: "fa-briefcase", bgFrom: "from-orange-50", bgTo: "to-orange-100", iconBg: "bg-orange-600" },
  { name: "Enterprise", icon: "fa-city", bgFrom: "from-slate-50", bgTo: "to-slate-100", iconBg: "bg-slate-700" },
  { name: "Home Services", icon: "fa-house-chimney-crack", bgFrom: "from-teal-50", bgTo: "to-teal-100", iconBg: "bg-teal-600" },
  { name: "Healthcare", icon: "fa-stethoscope", bgFrom: "from-red-50", bgTo: "to-red-100", iconBg: "bg-red-600" },
  { name: "Legal & Finance", icon: "fa-scale-balanced", bgFrom: "from-slate-50", bgTo: "to-slate-100", iconBg: "bg-slate-700" },
  { name: "IT & Tech", icon: "fa-code", bgFrom: "from-cyan-50", bgTo: "to-cyan-100", iconBg: "bg-cyan-700" },
  { name: "Design & Creative", icon: "fa-palette", bgFrom: "from-pink-50", bgTo: "to-pink-100", iconBg: "bg-pink-600" },
  { name: "Marketing & SEO", icon: "fa-chart-line", bgFrom: "from-lime-50", bgTo: "to-lime-100", iconBg: "bg-lime-600" },
  { name: "Events", icon: "fa-calendar-star", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "Education & Coaching", icon: "fa-graduation-cap", bgFrom: "from-yellow-50", bgTo: "to-yellow-100", iconBg: "bg-yellow-600" },
  { name: "Logistics & BPO", icon: "fa-truck-fast", bgFrom: "from-gray-100", bgTo: "to-gray-200", iconBg: "bg-gray-600" },
];

export function resolveShopCategoriesCounts(shops: ShopData[] = []): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of shopCategories) {
    counts[item.name] =
      item.name === "All"
        ? shops.length
        : filterShopsForNavbarCategories(shops, item.name).length;
  }
  return counts;
}

export function resolveProductCategoriesCounts(products: ProductData[] = []): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of productCategories) {
    counts[item.name] =
      item.name === "All"
        ? products.length
        : filterProductsForNavbarCategories(products, item.name).length;
  }
  return counts;
}

export function resolveServiceCategoriesCounts(services: ServiceData[] = []): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of serviceCategories) {
    counts[item.name] =
      item.name === "All"
        ? services.length
        : filterServicesForNavbarCategories(services, item.name).length;
  }
  return counts;
}

export function resolveServiceProviderCategoriesCounts(providers: ServiceProviderData[] = []): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of serviceProviderCategories) {
    counts[item.name] =
      item.name === "All"
        ? providers.length
        : filterProvidersForNavbarCategories(providers, item.name).length;
  }
  return counts;
}

export function formatCategoriesCount(count: number): string {
  const safeCount = typeof count === "number" && !isNaN(count) && count >= 0 ? count : 0;
  return safeCount.toLocaleString("en-US");
}

export function populateCategoriesCounts(
  categories: NavbarCategoriesItem[],
  countsMap?: Record<string, number> | null,
): NavbarCategoriesItem[] {
  return categories.map((item) => {
    const rawCount = countsMap ? countsMap[item.name] : undefined;
    const resolvedCount = typeof rawCount === "number" && !isNaN(rawCount) && rawCount >= 0 ? rawCount : 0;
    return {
      ...item,
      count: formatCategoriesCount(resolvedCount),
    };
  });
}
