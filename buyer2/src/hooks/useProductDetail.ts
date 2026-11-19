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

const reviewerPool = ["Alex M.", "Jordan K.", "Taylor P.", "Sam R.", "Morgan L.", "Riley N."];

function computeVariantDelta(selectedVariants: Record<string, string>, variants: ProductVariant[]): number {
  return variants.reduce((total, variantGroup, groupIndex) => {
    const selected = selectedVariants[variantGroup.name];
    const selectedIndex = variantGroup.options.findIndex((option) => option === selected);

    if (selectedIndex < 0) {
      return total;
    }

    return total + groupIndex * 1.25 + selectedIndex * 2.5;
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
  const category = product.category || "General";
  const subCategory = product.subCategory || "General";

  const specifications = useMemo(() => {
    const specEntries = Object.entries(product.specifications ?? {}).map(([label, value]) => ({
      label: toSentenceCase(label),
      value,
    }));
    const baseEntries = [
      { label: "Brand", value: brand },
      { label: "Category", value: category },
      { label: "Sub Category", value: subCategory },
      { label: "SKU", value: sku },
    ];

    return [...specEntries, ...baseEntries].filter(
      (entry, index, all) => all.findIndex((candidate) => candidate.label === entry.label) === index,
    );
  }, [brand, category, product.specifications, sku, subCategory]);

  const isInStock = product.stock?.inStock ?? (product.product_stock_quantity > 0);
  const features = useMemo(() => {
    const fromTags = (product.tags ?? []).slice(0, 5).map((tag) => `${toSentenceCase(tag)} optimized design and usage.`);
    const stockFeature = isInStock
      ? "Ready stock and dispatch support available."
      : "Back-order support available with updates.";

    return [`${toSentenceCase(subCategory)} crafted for everyday reliability.`, ...fromTags, stockFeature];
  }, [isInStock, product.tags, subCategory]);

  const resolvedRating = Number(product.rating ?? 4.5);
  const resolvedReviewsCount = Number(product.reviewsCount ?? 0);
  const ratingBreakdown = useMemo(
    () => calculateRatingBreakdown(resolvedRating, resolvedReviewsCount),
    [resolvedRating, resolvedReviewsCount],
  );

  const reviews = useMemo<ProductDetailReview[]>(() => {
    const tags = product.tags ?? [];
    const topicTags = tags.length > 0 ? tags : [category, subCategory];

    return reviewerPool.slice(0, 4).map((author, idx) => {
      const tag = topicTags[idx % topicTags.length];
      const reviewRating = Math.max(3.6, Math.min(5, resolvedRating + (idx % 2 === 0 ? 0.2 : -0.2)));
      const month = (idx + 2).toString().padStart(2, "0");

      return {
        id: `${product.product_id}-review-${idx + 1}`,
        author,
        rating: Number(reviewRating.toFixed(1)),
        title: `${toSentenceCase(tag)} quality exceeded expectations`,
        body: `Great value for ${toSentenceCase(tag)} buyers. Product quality, packaging, and delivery timeline were all handled professionally.`,
        date: `2026-${month}-12`,
        verifiedPurchase: idx !== 3,
      };
    });
  }, [category, product.product_id, resolvedRating, subCategory, product.tags]);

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

    return pool
      .filter((candidate) => (candidate.category && candidate.category === product.category) || candidate.shop_id === product.shop_id)
      .sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0))
      .slice(0, 6);
  }, [product.category, product.product_id, product.shop_id, productsData]);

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
