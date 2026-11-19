import Image from "next/image";
import Link from "next/link";
import { memo } from "react";

interface OpenedTradeLogoProps {
  variant?: "light" | "dark";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  showTagline?: boolean;
  iconOnly?: boolean;
  href?: string;
  className?: string;
}

export const OpenedTradeLogo = memo(function OpenedTradeLogo({
  variant = "light",
  size = "md",
  showTagline = false,
  iconOnly = false,
  href = "/",
  className = "",
}: OpenedTradeLogoProps) {
  // Dimension and typography mappings
  const iconPx =
    size === "xs" ? 24 : size === "sm" ? 30 : size === "lg" ? 48 : size === "xl" ? 64 : 38;
  const textSize =
    size === "xs"
      ? "text-base"
      : size === "sm"
      ? "text-lg"
      : size === "lg"
      ? "text-2xl sm:text-3xl"
      : size === "xl"
      ? "text-3xl sm:text-4xl"
      : "text-xl sm:text-2xl";
  const isDark = variant === "dark";

  const content = (
    <div className={`inline-flex items-center gap-2.5 sm:gap-3 group select-none ${className}`}>
      {/* Official Brand Round Icon */}
      <div
        className="relative flex-shrink-0 transition-transform duration-300 group-hover:scale-105"
        style={{ width: iconPx, height: iconPx }}
      >
        <Image
          src="/images/openedtrade-logo.png"
          alt="OpenedTrade.com Logo"
          fill
          sizes={`${iconPx}px`}
          className="object-contain drop-shadow-[0_2px_10px_rgba(245,158,11,0.35)]"
          priority
        />
      </div>

      {/* Typography */}
      {!iconOnly && (
        <div className="flex flex-col leading-none">
          <div className={`font-black tracking-tight ${textSize} flex items-baseline`}>
            <span className={isDark ? "text-white" : "text-slate-900"}>Opened</span>
            <span className="bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 bg-clip-text text-transparent font-black">
              Trade
            </span>
            <span className="text-amber-500 font-extrabold text-[0.65em] ml-0.5 tracking-normal">
              .com
            </span>
          </div>
          {showTagline && (
            <span
              className={`text-[9.5px] font-bold tracking-wide uppercase mt-0.5 ${
                isDark ? "text-slate-300" : "text-slate-500"
              }`}
            >
              One Marketplace. Endless Opportunities.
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
