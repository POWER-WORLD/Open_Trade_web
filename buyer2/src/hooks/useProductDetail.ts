"use client";

import { useMemo } from "react";

import type { ProductData, ProductVariant } from "@/types/product";
import {
  calculateRatingBreakdown,
  formatMoney,
  toSentenceCase,
  type RatingBreakdownItem,
} from "@/utils/formatters";
import { resolveImageList, resolveImageSource } from "@/utils/imageSource";
import { normalizeTaxonomyValues } from "@/utils/taxonomy";

export type ProductDetailReview = {
  id: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  date: string;
  verifiedPurchase: boolean;
};

export type ProductRatingBreakdown = RatingBreakdownItem;

function parseOptionPriceAdjustment(option: string): number {
  const match = option.match(/\(\s*([+-]?[\d,]+(?:\.\d+)?)\s*\)/) || option.match(/[+-]\s*₹?\$?\s*([\d,]+(?:\.\d+)?)/);
  if (match) {
    const cleanNum = Number(match[1].replace(/,/g, ""));
    if (Number.isFinite(cleanNum)) {
      return match[0].includes("-") ? -cleanNum : cleanNum;
    }
  }
  return 0;
}

function computeVariantDelta(selectedVariants: Record<string, string>, variants: ProductVariant[]): number {
  return variants.reduce((total, variantGroup) => {
    const selected = selectedVariants[variantGroup.name];
    if (!selected) {
      return total;
    }

    return total + parseOptionPriceAdjustment(selected);
  }, 0);
}

export function getDefaultVariantSelection(variants: ProductVariant[]): Record<string, string> {
  return variants.reduce<Record<string, string>>((acc, variant) => {
    if (variant.options.length > 0) {
      acc[variant.name] = variant.options[0];
    }

    return acc;
  }, {});
}

function stripHtmlText(html: string): string {
  if (!html) return "";
  return html.replace(/<[^>]*>?/gm, "").trim();
}

export function useProductDetail(
  product: ProductData,
  productsData: ProductData[] | undefined,
  selectedVariants: Record<string, string>,
) {
  const galleryImages = useMemo(() => {
    const images = product.product_images && product.product_images.length > 0
      ? product.product_images
      : (product.media?.images ?? []);
    const thumb = product.media?.thumbnail || images[0] || "";
    return resolveImageList([resolveImageSource(thumb), ...images]);
  }, [product.media?.images, product.media?.thumbnail, product.product_images]);

  const variantGroups = useMemo(() => product.variants ?? [], [product.variants]);

  const canonicalPrice = Number(product.product_price ?? 0);
  const canonicalDiscountPrice = Number(product.product_discount_price ?? 0);
  const pricingObjPrice = Number(product.pricing?.price ?? 0);
  const pricingObjDiscount = Number(product.pricing?.discountPrice ?? 0);

  const basePrice = canonicalPrice > 0 ? canonicalPrice : (pricingObjPrice > 0 ? pricingObjPrice : 0);
  const discountPrice = canonicalDiscountPrice > 0 ? canonicalDiscountPrice : pricingObjDiscount;
  const hasDiscount = discountPrice > 0 && discountPrice < basePrice;
  const baseCurrentPrice = hasDiscount ? discountPrice : basePrice;

  // Stable key for variant selection to prevent recalculation on reference-only mutations
  const variantSelectionKey = useMemo(() => JSON.stringify(selectedVariants), [selectedVariants]);

  const variantDelta = useMemo(
    () => computeVariantDelta(selectedVariants, variantGroups),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [variantSelectionKey, variantGroups],
  );

  const currentPrice = useMemo(
    () => Number((baseCurrentPrice + variantDelta).toFixed(2)),
    [baseCurrentPrice, variantDelta],
  );

  const originalPrice = useMemo(
    () => (hasDiscount ? Number((basePrice + variantDelta).toFixed(2)) : null),
    [hasDiscount, basePrice, variantDelta],
  );

  const currency = product.pricing?.currency || "INR";

  const currentPriceLabel = useMemo(() => formatMoney(currentPrice, currency), [currentPrice, currency]);
  const originalPriceLabel = useMemo(
    () => (originalPrice ? formatMoney(originalPrice, currency) : null),
    [originalPrice, currency],
  );

  const effectiveDiscountPercent = useMemo(() => {
    if (!originalPrice || originalPrice <= 0) {
      return 0;
    }

    return Math.max(0, Math.round(((originalPrice - currentPrice) / originalPrice) * 100));
  }, [currentPrice, originalPrice]);

  const rawDescription = product.product_description || product.description || "";
  const shortDescription = useMemo(() => {
    const plainDesc = stripHtmlText(rawDescription);
    if (plainDesc.length <= 180) {
      return plainDesc;
    }

    return `${plainDesc.slice(0, 177).trim()}...`;
  }, [rawDescription]);

  const sku = product.stock?.sku || product.product_id;
  const brand = product.brand || "Brand";
  const categories = useMemo(
    () => normalizeTaxonomyValues(product.categories, ["General"]),
    [product.categories],
  );
  const subcategories = useMemo(
    () => normalizeTaxonomyValues(product.subcategories),
    [product.subcategories],
  );
  const categoriesLabel = categories.join(", ");
  const subcategoriesLabel = subcategories.length > 0 ? subcategories.join(", ") : "General";

  const specifications = useMemo(() => {
    const specEntries = Object.entries(product.specifications ?? {}).map(([label, value]) => ({
      label: toSentenceCase(label),
      value,
    }));
    const baseEntries = [
      { label: "Brand", value: brand },
      { label: "Categories", value: categoriesLabel },
      { label: "Subcategories", value: subcategoriesLabel },
      { label: "SKU", value: sku },
    ];

    return [...specEntries, ...baseEntries].filter(
      (entry, index, all) => all.findIndex((candidate) => candidate.label === entry.label) === index,
    );
  }, [brand, categoriesLabel, product.specifications, sku, subcategoriesLabel]);

  const isInStock = product.stock?.inStock ?? (product.product_stock_quantity > 0);
  const features = useMemo(() => {
    const fromTags = (product.tags ?? []).slice(0, 5).map((tag) => `${toSentenceCase(tag)} optimized design and usage.`);
    const stockFeature = isInStock
      ? "Ready stock and dispatch support available."
      : "Back-order support available with updates.";

    return [`${toSentenceCase(subcategories[0] || categories[0] || "General")} crafted for everyday reliability.`, ...fromTags, stockFeature];
  }, [categories, isInStock, product.tags, subcategories]);

  const resolvedRating = typeof product.rating === "number" && Number.isFinite(product.rating)
    ? Math.max(0, product.rating)
    : 0;
  const resolvedReviewsCount = typeof product.reviewsCount === "number" && Number.isFinite(product.reviewsCount)
    ? Math.max(0, product.reviewsCount)
    : 0;
  const ratingBreakdown = useMemo(
    () => calculateRatingBreakdown(resolvedRating, resolvedReviewsCount),
    [resolvedRating, resolvedReviewsCount],
  );

  const reviews = useMemo<ProductDetailReview[]>(() => {
    // If the product has zero reviews or no reviewsCount, return an empty array rather than fake mock reviews
    if (resolvedReviewsCount === 0) {
      return [];
    }

    // If actual reviews are present on the product record, normalize them
    const productAny = product as Record<string, unknown>;
    if (Array.isArray(productAny.reviews) && productAny.reviews.length > 0) {
      return (productAny.reviews as Array<Record<string, unknown>>).map((rev, idx) => ({
        id: String(rev.review_id || rev.id || `${product.product_id}-review-${idx + 1}`),
        author: String(rev.reviewer_name || rev.author || `Reviewer ${idx + 1}`),
        rating: Number(rev.review_rating ?? rev.rating ?? resolvedRating),
        title: String(rev.review_title || rev.title || "Product Review"),
        body: String(rev.review_description || rev.body || rev.comment || ""),
        date: String(rev.createdAt || rev.date || new Date().toISOString().split("T")[0]),
        verifiedPurchase: Boolean(rev.is_verified_purchase ?? rev.verifiedPurchase ?? true),
      }));
    }

    return [];
  }, [product, resolvedRating, resolvedReviewsCount]);

  const isFreeShipping = product.shipping?.freeShipping ?? true;
  const estimatedDays = product.shipping?.estimatedDays || "3-5";
  const shippingSummary = useMemo(
    () => (isFreeShipping ? "Free shipping available" : "Standard shipping charges apply"),
    [isFreeShipping],
  );
  const deliveryEstimate = useMemo(
    () => `Estimated delivery: ${estimatedDays} business days`,
    [estimatedDays],
  );
  const returnPolicySummary = useMemo(
    () => (product.warranty?.toLowerCase().includes("return") ? product.warranty : "30-day return and replacement policy"),
    [product.warranty],
  );
  const warrantyInfo = useMemo(
    () => product.warranty ?? "Standard manufacturer warranty included",
    [product.warranty],
  );

  const relatedProducts = useMemo(() => {
    const pool = (productsData ?? []).filter((candidate) => candidate.product_id !== product.product_id);
    const productCatKeys = new Set(categories.map((entry) => entry.toLowerCase()));

    return pool
      .filter((candidate) => {
        const candidateCats = normalizeTaxonomyValues(candidate.categories);
        const matchesCategories = candidateCats.some((entry) => productCatKeys.has(entry.toLowerCase()));
        return matchesCategories || candidate.shop_id === product.shop_id;
      })
      .sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0))
      .slice(0, 6);
  }, [categories, product.product_id, product.shop_id, productsData]);

  return useMemo(
    () => ({
      galleryImages,
      variantGroups,
      variantDelta,
      currentPrice,
      originalPrice,
      effectiveDiscountPercent,
      currentPriceLabel,
      originalPriceLabel,
      shortDescription,
      specifications,
      features,
      ratingBreakdown,
      reviews,
      shippingSummary,
      deliveryEstimate,
      returnPolicySummary,
      warrantyInfo,
      relatedProducts,
    }),
    [
      galleryImages,
      variantGroups,
      variantDelta,
      currentPrice,
      originalPrice,
      effectiveDiscountPercent,
      currentPriceLabel,
      originalPriceLabel,
      shortDescription,
      specifications,
      features,
      ratingBreakdown,
      reviews,
      shippingSummary,
      deliveryEstimate,
      returnPolicySummary,
      warrantyInfo,
      relatedProducts,
    ],
  );
}
