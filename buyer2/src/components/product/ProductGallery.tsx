"use client";

import { memo, useCallback, useEffect, useId, useRef, useState } from "react";
import { EcomImage } from "@/components/ui/EcomImage";
import { AppIcon } from "@/components/ui/AppIcon";

type ProductGalleryProps = {
  images: string[];
  productName: string;
};

export const ProductGallery = memo(function ProductGallery({ images, productName }: ProductGalleryProps) {
  // Normalize image list (fallback to placeholder if empty)
  const safeImages = images.length > 0 ? images : ["/images/placeholder-product.svg"];

  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomPosition, setZoomPosition] = useState("50% 50%");
  const [isZooming, setIsZooming] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(false);

  // Touch gesture state for mobile swiping
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  // Thumbnail container ref for smooth auto-scrolling
  const thumbnailListRef = useRef<HTMLDivElement | null>(null);
  const lightboxRef = useRef<HTMLDivElement | null>(null);

  const uniqueId = useId();

  // Clamp active index cleanly without synchronous setState in effect
  const resolvedActiveIndex = activeIndex < safeImages.length ? activeIndex : 0;
  const activeImage = safeImages[resolvedActiveIndex] ?? safeImages[0];

  const goToPrevious = useCallback(() => {
    setActiveIndex((prev) => {
      const current = prev < safeImages.length ? prev : 0;
      return current > 0 ? current - 1 : safeImages.length - 1;
    });
  }, [safeImages.length]);

  const goToNext = useCallback(() => {
    setActiveIndex((prev) => {
      const current = prev < safeImages.length ? prev : 0;
      return current < safeImages.length - 1 ? current + 1 : 0;
    });
  }, [safeImages.length]);

  // Touch swipe handlers
  const handleTouchStart = useCallback((event: React.TouchEvent) => {
    touchStartXRef.current = event.touches[0].clientX;
    touchStartYRef.current = event.touches[0].clientY;
  }, []);

  const handleTouchEnd = useCallback((event: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const deltaX = event.changedTouches[0].clientX - touchStartXRef.current;
    const deltaY = event.changedTouches[0].clientY - touchStartYRef.current;

    // Only register horizontal swipes (more horizontal than vertical movement)
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 40) {
      if (deltaX < 0) {
        goToNext();
      } else {
        goToPrevious();
      }
    }
    touchStartXRef.current = null;
    touchStartYRef.current = null;
  }, [goToNext, goToPrevious]);

  // Keyboard navigation for main gallery container
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToPrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToNext();
    }
  }, [goToNext, goToPrevious]);

  const handleMouseMove = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setZoomPosition(`${x}% ${y}%`);
  }, []);

  const handleMouseEnter = useCallback(() => setIsZooming(true), []);
  const handleMouseLeave = useCallback(() => setIsZooming(false), []);

  // Lightbox keyboard controls and scroll locking
  useEffect(() => {
    if (!isLightboxOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsLightboxOpen(false);
        setLightboxZoom(false);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goToPrevious();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goToNext();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [goToNext, goToPrevious, isLightboxOpen]);

  // Focus trap for lightbox
  useEffect(() => {
    if (!isLightboxOpen || !lightboxRef.current) return;
    const focusableElements = lightboxRef.current.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    }
  }, [isLightboxOpen]);

  // Auto-scroll active thumbnail into view
  useEffect(() => {
    if (!thumbnailListRef.current) return;
    const activeThumbnail = thumbnailListRef.current.querySelector<HTMLElement>(`[data-thumbnail-index="${resolvedActiveIndex}"]`);
    if (activeThumbnail) {
      activeThumbnail.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [resolvedActiveIndex]);

  return (
    <section
      aria-label="Product media gallery"
      className="space-y-3"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
    >
      <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[5.5rem_minmax(0,1fr)] lg:items-start lg:gap-4 xl:grid-cols-[6.5rem_minmax(0,1fr)]">
        
        {/* ── Left / Bottom Thumbnail Strip ── */}
        <div
          ref={thumbnailListRef}
          role="tablist"
          aria-label="Product thumbnails"
          className="order-2 flex gap-2 overflow-x-auto pb-1 scroll-smooth sm:gap-2.5 lg:order-1 lg:max-h-[34rem] lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:pb-0 lg:pr-1"
        >
          {safeImages.map((image, index) => {
            const isSelected = index === resolvedActiveIndex;
            return (
              <button
                key={`${image}-${index}`}
                role="tab"
                id={`product-thumb-${uniqueId}-${index}`}
                aria-selected={isSelected}
                aria-controls={`product-image-${uniqueId}`}
                aria-label={`View image ${index + 1} of ${safeImages.length}`}
                data-thumbnail-index={index}
                type="button"
                onClick={() => setActiveIndex(index)}
                className={`group relative shrink-0 aspect-square w-16 overflow-hidden rounded-xl border-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:w-20 lg:w-full ${
                  isSelected
                    ? "border-primary shadow-sm ring-2 ring-primary/20 scale-[0.98]"
                    : "border-slate-200 hover:border-slate-400 bg-slate-50 opacity-80 hover:opacity-100"
                }`}
              >
                <EcomImage
                  src={image}
                  alt={`${productName} thumbnail ${index + 1}`}
                  fill
                  sizes="100px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                {isSelected && (
                  <span className="sr-only">(Currently selected)</span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── Main High-Resolution Image Preview ── */}
        <div className="order-1 lg:order-2">
          <div
            id={`product-image-${uniqueId}`}
            role="tabpanel"
            aria-labelledby={`product-thumb-${uniqueId}-${resolvedActiveIndex}`}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-xs"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            {/* Primary Image Viewport */}
            <div className="relative aspect-[4/3] w-full sm:aspect-[16/11] lg:aspect-[4/3] xl:aspect-[1/1] max-h-[540px]">
              <EcomImage
                src={activeImage}
                alt={`${productName} - View ${resolvedActiveIndex + 1}`}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 50vw"
                className="object-contain p-2 sm:p-4 select-none"
                priority
              />
            </div>

            {/* Desktop Zoom Overlay (Lens Pan) */}
            {isZooming && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden bg-no-repeat transition-opacity duration-150 md:block z-10"
                style={{
                  backgroundImage: `url(${activeImage})`,
                  backgroundSize: "220%",
                  backgroundPosition: zoomPosition,
                  backgroundColor: "#ffffff",
                }}
              />
            )}

            {/* Floating Navigation Controls (Previous / Next chevrons) */}
            {safeImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToPrevious();
                  }}
                  aria-label="Previous product image"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white/90 text-slate-700 shadow-md backdrop-blur-xs transition hover:bg-white hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-10 sm:w-10 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <AppIcon name="chevron-left" className="text-xs sm:text-sm" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToNext();
                  }}
                  aria-label="Next product image"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white/90 text-slate-700 shadow-md backdrop-blur-xs transition hover:bg-white hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-10 sm:w-10 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <AppIcon name="chevron-right" className="text-xs sm:text-sm" />
                </button>
              </>
            )}

            {/* Top-Right Lightbox / Fullscreen Button */}
            <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                aria-label="Open full-screen image preview"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white/90 text-slate-700 shadow-xs backdrop-blur-xs transition hover:bg-white hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-9 sm:w-9"
              >
                <AppIcon name="expand" className="text-xs sm:text-sm" />
              </button>
            </div>

            {/* Bottom Counter Pill & Indicator Dots on Mobile */}
            <div className="absolute bottom-3 left-3 z-20 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white backdrop-blur-xs shadow-xs">
                <AppIcon name="image" className="text-[10px]" />
                {resolvedActiveIndex + 1} / {safeImages.length}
              </span>
            </div>

            {/* Mobile swipe indicator dots */}
            {safeImages.length > 1 && (
              <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1 sm:hidden">
                {safeImages.map((_, dotIdx) => (
                  <span
                    key={`dot-${dotIdx}`}
                    aria-hidden="true"
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      dotIdx === resolvedActiveIndex ? "w-4 bg-primary" : "w-1.5 bg-slate-400/60"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Accessible Full-Screen Lightbox Modal ── */}
      {isLightboxOpen && (
        <div
          ref={lightboxRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} image viewer`}
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-md transition-opacity"
        >
          {/* Lightbox Header Bar */}
          <div className="flex h-14 items-center justify-between border-b border-slate-800 px-4 sm:px-6">
            <div className="flex items-center gap-3 text-white">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Image {resolvedActiveIndex + 1} of {safeImages.length}
              </span>
              <span className="hidden sm:inline text-xs text-slate-600">|</span>
              <p className="hidden sm:inline truncate text-xs font-medium text-slate-300 max-w-sm">
                {productName}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLightboxZoom((prev) => !prev)}
                aria-label={lightboxZoom ? "Zoom out" : "Zoom in"}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-300 transition hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <AppIcon name={`fa-solid ${lightboxZoom ? "fa-magnifying-glass-minus" : "fa-magnifying-glass-plus"} text-xs`} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsLightboxOpen(false);
                  setLightboxZoom(false);
                }}
                aria-label="Close image viewer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-300 transition hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <AppIcon name="xmark" className="text-sm" />
              </button>
            </div>
          </div>

          {/* Lightbox Main Stage */}
          <div className="relative flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8">
            {/* Chevrons */}
            {safeImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goToPrevious}
                  aria-label="Previous image"
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 bg-slate-900/80 text-white shadow-lg backdrop-blur-xs transition hover:bg-slate-800 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <AppIcon name="chevron-left" className="text-sm" />
                </button>
                <button
                  type="button"
                  onClick={goToNext}
                  aria-label="Next image"
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 bg-slate-900/80 text-white shadow-lg backdrop-blur-xs transition hover:bg-slate-800 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <AppIcon name="chevron-right" className="text-sm" />
                </button>
              </>
            )}

            {/* High-res Image in Lightbox */}
            <div
              className={`relative max-h-[75vh] w-full max-w-4xl transition-all duration-300 flex items-center justify-center ${
                lightboxZoom ? "scale-125 cursor-zoom-out" : "scale-100 cursor-zoom-in"
              }`}
              onClick={() => setLightboxZoom((prev) => !prev)}
            >
              <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full h-[65vh]">
                <EcomImage
                  src={activeImage}
                  alt={`${productName} full preview`}
                  fill
                  sizes="100vw"
                  className="object-contain"
                />
              </div>
            </div>
          </div>

          {/* Lightbox Bottom Thumbnail Bar */}
          <div className="border-t border-slate-800 bg-slate-950/80 px-4 py-3 backdrop-blur-xs">
            <div className="mx-auto flex max-w-2xl items-center justify-center gap-2 overflow-x-auto">
              {safeImages.map((thumbImg, thumbIdx) => (
                <button
                  key={`lightbox-thumb-${thumbIdx}`}
                  type="button"
                  onClick={() => setActiveIndex(thumbIdx)}
                  aria-label={`Switch to image ${thumbIdx + 1}`}
                  className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                    thumbIdx === resolvedActiveIndex
                      ? "border-primary ring-2 ring-primary/40 scale-105"
                      : "border-slate-700 opacity-60 hover:opacity-100"
                  }`}
                >
                  <EcomImage
                    src={thumbImg}
                    alt=""
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
});

ProductGallery.displayName = "ProductGallery";
