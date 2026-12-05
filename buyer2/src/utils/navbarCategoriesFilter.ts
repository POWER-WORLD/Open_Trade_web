import type { ProductData } from "@/types/product";
import type { ServiceProviderData } from "@/types/provider";
import type { ServiceData } from "@/types/service";
import type { ShopData } from "@/types/shop";
import { normalizeTaxonomyValues } from "@/utils/taxonomy";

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

const TAXONOMY_ALIASES: Record<string, string[]> = {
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

const buildTerms = (selectedValue: string) => {
  const normalizedKey = normalizeKey(selectedValue);
  if (!normalizedKey || normalizedKey === "all") {
    return [] as string[];
  }

  const phrase = normalizeSpaces(selectedValue);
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

  for (const alias of TAXONOMY_ALIASES[normalizedKey] ?? []) {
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

const filterByTaxonomyTerms = <T>(items: T[], selectedValue: string, toSearchText: (item: T) => string) => {
  const terms = buildTerms(selectedValue);
  if (terms.length === 0) {
    return items;
  }

  return items.filter((item) => {
    const haystack = normalizeSpaces(toSearchText(item));
    return terms.some((term) => hasTermMatch(haystack, term));
  });
};

export const filterShopsForNavbarCategories = (shops: ShopData[], selectedValue: string) =>
  filterByTaxonomyTerms(
    shops,
    selectedValue,
    (shop) =>
      `${shop.shop_name || shop.name || ""} ${shop.shop_description || shop.description || ""} ${shop.tagline || ""} ${normalizeTaxonomyValues(shop.categories).join(" ")} ${normalizeTaxonomyValues(shop.subcategories).join(" ")} ${(shop.tags ?? []).map((tag) => tag.name).join(" ")}`,
  );

export const filterProductsForNavbarCategories = (products: ProductData[], selectedValue: string) =>
  filterByTaxonomyTerms(
    products,
    selectedValue,
    (product) =>
      `${product.product_name || product.name || ""} ${product.product_brand_id || product.brand || ""} ${normalizeTaxonomyValues(product.categories).join(" ")} ${normalizeTaxonomyValues(product.subcategories).join(" ")} ${product.product_description || product.description || ""} ${(product.tags ?? []).join(" ")}`,
  );

export const filterProvidersForNavbarCategories = (providers: ServiceProviderData[], selectedValue: string) =>
  filterByTaxonomyTerms(
    providers,
    selectedValue,
    (provider) => {
      const inferredMode = (provider.serviceAreas ?? []).some((area) => /remote|global/i.test(area)) ? "online remote virtual" : "local onsite";
      return `${provider.provider_name || provider.name || ""} ${provider.provider_description || provider.description || ""} ${provider.tagline ?? ""} ${normalizeTaxonomyValues(provider.categories).join(" ")} ${normalizeTaxonomyValues(provider.subcategories).join(" ")} ${(provider.tags ?? []).map((tag) => tag.name ?? "").join(" ")} ${(provider.serviceAreas ?? []).join(" ")} ${provider.business?.type ?? ""} ${inferredMode}`;
    },
  );

export const filterServicesForNavbarCategories = (services: ServiceData[], selectedValue: string) =>
  filterByTaxonomyTerms(
    services,
    selectedValue,
    (service) =>
      `${service.service_name || service.name || ""} ${service.service_description || service.description || ""} ${normalizeTaxonomyValues(service.categories).join(" ")} ${normalizeTaxonomyValues(service.subcategories).join(" ")} ${(service.tags ?? []).join(" ")} ${(service.serviceAreas ?? []).join(" ")}`,
  );
