import { memo, type ReactNode } from "react";

import { DefaultHeroBanner, type DefaultHeroBannerProps } from "@/features/home/components/DefaultHeroBanner";

export interface HeroBannerShellProps extends DefaultHeroBannerProps {
  children?: ReactNode;
  className?: string;
  ariaLabel?: string;
  storesCount?: number;
  productsCount?: number;
  servicesCount?: number;
  averageRating?: number;
}

export const HeroBannerShell = memo(function HeroBannerShell({
  children,
  className = "",
  ariaLabel = "Marketplace Featured Hero Banner",
  storesCount,
  productsCount,
  servicesCount,
  averageRating,
  ...bannerProps
}: HeroBannerShellProps) {
  if (children) {
    return (
      <section
        role="region"
        aria-label={ariaLabel}
        className={`w-full animate-fadeIn ${className}`.trim()}
      >
        {children}
      </section>
    );
  }

  return (
    <div className={`w-full animate-fadeIn ${className}`.trim()}>
      <DefaultHeroBanner
        storesCount={storesCount}
        productsCount={productsCount}
        servicesCount={servicesCount}
        averageRating={averageRating}
        {...bannerProps}
      />
    </div>
  );
});

export default HeroBannerShell;
