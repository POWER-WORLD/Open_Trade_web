"use client";

import { Children, memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AppIcon } from "@/components/ui/AppIcon";

export interface FeaturedSectionProps {
  title: string;
  subtitle?: string;
  badgeLabel?: string;
  children: ReactNode;
  isShopSection?: boolean;
  wideCards?: boolean;
  className?: string;
}

export const FeaturedSection = memo(function FeaturedSection({
  title,
  subtitle,
  badgeLabel = "Curated Highlight",
  children,
  isShopSection = false,
  wideCards = false,
  className = "",
}: FeaturedSectionProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const cardNodes = useMemo(() => Children.toArray(children), [children]);
  const hasCards = cardNodes.length > 0;

  const updateScrollBounds = useCallback(() => {
    const element = scrollContainerRef.current;
    if (!element) {
      return;
    }

    const { scrollLeft, scrollWidth, clientWidth } = element;
    // Allow a 2px tolerance for fractional subpixel rendering
    setCanScrollLeft(scrollLeft > 2);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 2);
  }, []);

  useEffect(() => {
    const element = scrollContainerRef.current;
    if (!element) {
      return;
    }

    const handleScroll = () => {
      updateScrollBounds();
    };

    const rafId = window.requestAnimationFrame(() => {
      updateScrollBounds();
    });

    element.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", updateScrollBounds);

    return () => {
      window.cancelAnimationFrame(rafId);
      element.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", updateScrollBounds);
    };
  }, [updateScrollBounds, cardNodes.length]);

  const handleScrollPrev = useCallback(() => {
    const element = scrollContainerRef.current;
    if (!element) {
      return;
    }

    const scrollAmount = element.clientWidth * 0.85;
    element.scrollBy({ left: -scrollAmount, behavior: "smooth" });
  }, []);

  const handleScrollNext = useCallback(() => {
    const element = scrollContainerRef.current;
    if (!element) {
      return;
    }

    const scrollAmount = element.clientWidth * 0.85;
    element.scrollBy({ left: scrollAmount, behavior: "smooth" });
  }, []);

  return (
    <section
      role="region"
      aria-labelledby={`featured-heading-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
      className={`space-y-3.5 sm:space-y-4 ${className}`.trim()}
    >
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          {badgeLabel && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-50 to-orange-50 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-amber-900 shadow-2xs">
              <AppIcon name="crown" className="text-[10px] text-amber-600" aria-hidden="true" />
              <span>{badgeLabel}</span>
            </div>
          )}
          <h2
            id={`featured-heading-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
            className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl"
          >
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm font-medium text-slate-600 max-w-3xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {/* Desktop Prev/Next Controls */}
        {hasCards && (
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              aria-label={`Scroll ${title} left`}
              onClick={handleScrollPrev}
              disabled={!canScrollLeft}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <AppIcon name="chevron-left" className="text-xs" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={`Scroll ${title} right`}
              onClick={handleScrollNext}
              disabled={!canScrollRight}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <AppIcon name="chevron-right" className="text-xs" aria-hidden="true" />
            </button>
          </div>
        )}
      </header>

      {/* Responsive Horizontal Touch Scroll with Snap Scrolling */}
      {hasCards ? (
        <div
          ref={scrollContainerRef}
          tabIndex={0}
          role="region"
          aria-label={`${title} carousel`}
          className="flex w-full overflow-x-auto snap-x snap-mandatory scroll-smooth hide-scrollbar gap-4 sm:gap-5 pb-3 pt-1 -mx-1 px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40 rounded-xl"
        >
          {cardNodes.map((card, index) => (
            <div
              key={`featured-card-wrapper-${index}`}
              className={`${
                isShopSection || wideCards
                  ? "w-[84vw] min-w-[280px] max-w-[360px] sm:w-[calc(50%-10px)] sm:min-w-[300px] lg:w-[calc(33.333%-14px)] xl:w-[calc(25%-15px)]"
                  : "w-[82vw] max-w-[320px] sm:w-[calc(50%-10px)] md:w-[calc(33.333%-14px)] lg:w-[calc(25%-15px)] xl:w-[calc(20%-16px)]"
              } shrink-0 snap-start h-full flex flex-col animate-fadeInUp`}
              style={{
                animationDelay: `${Math.min(index * 40, 400)}ms`,
                animationFillMode: "both",
              }}
            >
              {card}
            </div>
          ))}
        </div>
      ) : (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs sm:text-sm text-slate-500"
        >
          <AppIcon name="inbox" className="mb-2 text-2xl text-slate-400" aria-hidden="true" />
          <p>No featured items currently available in these categories.</p>
        </div>
      )}
    </section>
  );
});

export default FeaturedSection;
