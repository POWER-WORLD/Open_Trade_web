import Image from "next/image";
import Link from "next/link";
import { memo } from "react";

import { BRAND_ASSETS, BRAND_TAGLINE } from "@/constants/brand";
import { cn } from "@/lib/utils";

export interface OpenedTradeLogoProps {
  variant?: "light" | "dark";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  showTagline?: boolean;
  tagline?: string;
  iconOnly?: boolean;
  href?: string;
  className?: string;
}

const ICON_DIMENSION_BY_SIZE: Record<NonNullable<OpenedTradeLogoProps["size"]>, number> = {
  xs: 24,
  sm: 30,
  md: 38,
  lg: 48,
  xl: 64,
};

const WORDMARK_SIZE_BY_SIZE: Record<NonNullable<OpenedTradeLogoProps["size"]>, string> = {
  xs: "text-base",
  sm: "text-lg",
  md: "text-xl sm:text-2xl",
  lg: "text-2xl sm:text-3xl",
  xl: "text-3xl sm:text-4xl",
};

/**
 * Official OpenedTrade brand mark and wordmark, matching the buyer2 design system.
 */
export const OpenedTradeLogo = memo(function OpenedTradeLogo({
  variant = "light",
  size = "md",
  showTagline = false,
  tagline = BRAND_TAGLINE,
  iconOnly = false,
  href = "/",
  className = "",
}: OpenedTradeLogoProps) {
  const iconDimension = ICON_DIMENSION_BY_SIZE[size];
  const wordmarkSize = WORDMARK_SIZE_BY_SIZE[size];
  const isDark = variant === "dark";

  const content = (
    <div className={cn("group inline-flex select-none items-center gap-2.5 sm:gap-3", className)}>
      <div
        className="relative shrink-0 transition-transform duration-300 group-hover:scale-105"
        style={{ width: iconDimension, height: iconDimension }}
      >
        <Image
          src={BRAND_ASSETS.logo}
          alt="OpenedTrade Logo"
          fill
          sizes={`${iconDimension}px`}
          className="object-contain drop-shadow-[0_2px_10px_rgba(245,158,11,0.35)]"
          priority
        />
      </div>

      {!iconOnly && (
        <div className="flex flex-col leading-none">
          <div className={cn("flex items-baseline font-black tracking-tight", wordmarkSize)}>
            <span className={isDark ? "text-white" : "text-slate-900"}>Opened</span>
            <span className="bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 bg-clip-text font-black text-transparent">
              Trade
            </span>
          </div>
          {showTagline && (
            <span
              className={cn(
                "mt-0.5 text-[9.5px] font-bold uppercase tracking-wide",
                isDark ? "text-slate-300" : "text-slate-500"
              )}
            >
              {tagline}
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex items-center rounded-xl focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500/50"
        aria-label="OpenedTrade Home"
      >
        {content}
      </Link>
    );
  }

  return content;
});

OpenedTradeLogo.displayName = "OpenedTradeLogo";

