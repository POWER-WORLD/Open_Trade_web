import type { ProductData } from "@/types/product";
import type { ServiceProviderData } from "@/types/provider";
import type { ServiceData } from "@/types/service";
import type { ShopData } from "@/types/shop";

const STOP_WORDS = new Set([
  "all",
  "and",
  "the",
  "shop",
  "shops",
  "store",
  "stores",
  "service",
  "services",
  "provider",
  "providers",
]);

const CATEGORY_ALIASES: Record<string, string[]> = {
  clothing_stores: ["clothing", "apparel", "fashion", "menswear", "womenswear", "activewear", "textiles", "footwear"],
  electronic_shops: ["electronics", "electronic", "tech", "mobile", "laptop", "gaming", "camera", "audio", "smart"],
  grocery_stores: ["grocery", "food", "snacks", "beverages", "milk", "bread"],
  supermarkets: ["grocery", "food", "daily essentials"],
  bakeries: ["bakery", "bread", "cake", "pastry"],
  pharmacies: ["pharmacy", "medical", "health", "wellness"],
  hardware_stores: ["hardware", "tools", "repair", "home improvement"],
  bookshops: ["book", "books", "stationery"],
  furniture_stores: ["furniture", "decor", "home decor", "lighting"],
  sports_shops: ["sports", "fitness", "athletic", "cycling", "camping", "outdoor"],
  convenience_stores: ["convenience", "daily essentials", "grocery"],

  mobiles: ["mobile", "phone", "smartphone"],
  t_shirts: ["t shirt", "tee", "shirt", "apparel", "activewear"],
  jeans: ["jeans", "denim", "trousers"],
  refrigerators: ["refrigerator", "fridge", "appliance"],
  microwave_ovens: ["microwave", "oven", "appliance"],
  sofas: ["sofa", "couch", "furniture"],
  dining_tables: ["dining", "table", "furniture"],
  luxury_watches: ["watch", "watches", "wearable", "accessories"],
  designer_bags: ["bag", "bags", "accessories"],

  local_services: ["local", "nearby", "onsite", "on site"],
  in_shop_services: ["in shop", "onsite", "local"],
  online_services: ["online", "remote", "virtual", "digital", "global"],
  professionals: ["professional", "expert", "licensed", "certified"],
  freelancers: ["freelancer", "independent", "solo"],
  agencies: ["agency", "corporation", "llc", "private limited", "company"],
  consulting_firms: ["consulting", "advisor", "firm"],
  enterprise: ["enterprise", "corporation", "company"],
  it_tech: ["it", "tech", "technology", "computer", "network"],
  design_creative: ["design", "creative", "graphics"],
  marketing_seo: ["marketing", "seo", "growth"],
  education_coaching: ["education", "coaching", "training"],
  logistics_bpo: ["logistics", "bpo", "operations"],

  home_services: ["home services", "plumbing", "hvac", "electrical", "repair", "maintenance"],
  personal_care: ["personal care", "wellness", "beauty"],
  salon_spa: ["salon", "spa", "beauty"],
  automotive: ["auto", "car", "vehicle"],
  repair_fixing: ["repair", "fixing", "maintenance"],
  web_development: ["web", "development", "software"],
  app_development: ["app", "development", "mobile"],
  graphic_design: ["graphic", "design", "creative"],
  video_editing: ["video", "editing", "media"],
  content_writing: ["content", "writing", "copywriting"],
  seo_marketing: ["seo", "marketing", "growth"],
  it_support: ["it", "support", "tech", "computer", "network"],
  virtual_assistant: ["virtual assistant", "assistant", "remote"],
};

const normalizeSpaces = (value: string) =>
  value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const normalizeKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

const singularize = (word: string) => {
  if (word.endsWith("ies") && word.length > 4) {
    return `${word.slice(0, -3)}y`;
  }

  if (word.endsWith("s") && word.length > 3) {
    return word.slice(0, -1);
  }

  return word;
};

const buildTerms = (selectedCategory: string) => {
  const normalizedKey = normalizeKey(selectedCategory);
  if (!normalizedKey || normalizedKey === "all") {
    return [] as string[];
  }

  const phrase = normalizeSpaces(selectedCategory);
  const baseWords = phrase
    .split(" ")
    .filter(Boolean)
    .filter((word) => !STOP_WORDS.has(word));

  const terms = new Set<string>();

  if (phrase) {
    terms.add(phrase);
  }

  for (const word of baseWords) {
    if (word.length > 2) {
      terms.add(word);
      terms.add(singularize(word));
    }
  }

  for (const alias of CATEGORY_ALIASES[normalizedKey] ?? []) {
    const normalizedAlias = normalizeSpaces(alias);
    if (normalizedAlias.length > 1) {
      terms.add(normalizedAlias);
    }
  }

  return Array.from(terms).filter((term) => term.length > 1);
};

const hasTermMatch = (haystack: string, term: string) => {
  if (!term) {
    return false;
  }

  const paddedHaystack = ` ${haystack} `;
  const paddedTerm = ` ${term} `;
  return paddedHaystack.includes(paddedTerm);
};

const filterByCategoryTerms = <T>(items: T[], selectedCategory: string, toSearchText: (item: T) => string) => {
  const terms = buildTerms(selectedCategory);
  if (terms.length === 0) {
    return items;
  }

  return items.filter((item) => {
    const haystack = normalizeSpaces(toSearchText(item));
    return terms.some((term) => hasTermMatch(haystack, term));
  });
};

export const filterShopsForNavbarCategory = (shops: ShopData[], selectedCategory: string) =>
  filterByCategoryTerms(
    shops,
    selectedCategory,
    (shop) =>
      `${shop.shop_name || shop.name || ""} ${shop.shop_description || shop.description || ""} ${shop.tagline || ""} ${(shop.seller_space_categories ?? []).join(" ")} ${(shop.seller_space_subcategories ?? []).join(" ")} ${(shop.tags ?? []).map((tag) => tag.name).join(" ")}`,
  );

export const filterProductsForNavbarCategory = (products: ProductData[], selectedCategory: string) =>
  filterByCategoryTerms(
    products,
    selectedCategory,
    (product) =>
      `${product.product_name || product.name || ""} ${product.product_brand_id || product.brand || ""} ${product.product_category_id || product.category || ""} ${product.product_subcategory_id || product.subCategory || ""} ${product.product_description || product.description || ""} ${(product.tags ?? []).join(" ")}`,
  );

export const filterProvidersForNavbarCategory = (providers: ServiceProviderData[], selectedCategory: string) =>
  filterByCategoryTerms(
    providers,
    selectedCategory,
    (provider) => {
      const inferredMode = (provider.serviceAreas ?? []).some((area) => /remote|global/i.test(area)) ? "online remote virtual" : "local onsite";
      return `${provider.provider_name || provider.name || ""} ${provider.provider_description || provider.description || ""} ${provider.tagline ?? ""} ${(provider.seller_space_categories ?? []).join(" ")} ${(provider.seller_space_subcategories ?? []).join(" ")} ${(provider.tags ?? []).map((tag) => tag.name ?? "").join(" ")} ${(provider.serviceAreas ?? []).join(" ")} ${provider.business?.type ?? ""} ${inferredMode}`;
    },
  );

export const filterServicesForNavbarCategory = (services: ServiceData[], selectedCategory: string) =>
  filterByCategoryTerms(
    services,
    selectedCategory,
    (service) =>
      `${service.service_name || service.name || ""} ${service.service_description || service.description || ""} ${service.service_category_id || service.category || ""} ${service.service_subcategory_id || service.subCategory || ""} ${(service.tags ?? []).join(" ")} ${(service.serviceAreas ?? []).join(" ")}`,
  );
