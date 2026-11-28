/**
 * EcomImage — Production-grade ecommerce image primitive.
 *
 * Implements smooth progressive shimmer skeleton loading, fluid fade/scale
 * transitions, zero cumulative layout shift (CLS), and multi-tier fallback
 * recovery with accessible error states.
 */
"use client";

import Image from "next/image";
import type { ImageProps } from "next/image";
import { memo, useState } from "react";
import { AppIcon } from "@/components/ui/AppIcon";
import { shouldUnoptimizeImage } from "@/utils/imageSource";

export type EcomImageProps = Omit<ImageProps, "onError" | "onLoad"> & {
  fallbackSrc?: string;
  wrapperClassName?: string;
  showSkeletonWhileLoading?: boolean;
};

const DEFAULT_FALLBACK = "/images/placeholder-product.svg";

export const EcomImage = memo(function EcomImage({
  src,
  alt,
  className = "",
  wrapperClassName = "",
  fallbackSrc = DEFAULT_FALLBACK,
  showSkeletonWhileLoading = true,
  unoptimized,
  ...rest
}: EcomImageProps) {
  const [prevSrc, setPrevSrc] = useState(src);
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  if (prevSrc !== src) {
    setPrevSrc(src);
    setHasError(false);
    setIsLoaded(false);
    setFallbackFailed(false);
  }

  const currentSrc = hasError || !src ? fallbackSrc : src;
  const shouldUnoptimize = unoptimized ?? shouldUnoptimizeImage(currentSrc);

  return (
    <div
      aria-busy={!isLoaded}
      className={`relative h-full w-full overflow-hidden bg-slate-50 ${wrapperClassName}`}
    >
      {/* Loading Shimmer Skeleton */}
      {showSkeletonWhileLoading && !isLoaded && !fallbackFailed ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 flex items-center justify-center bg-slate-100/90 shimmer-effect"
        >
          <AppIcon name="image" className="text-2xl text-slate-300 opacity-60" />
        </div>
      ) : null}

      {/* Primary Image / Fallback image */}
      {!fallbackFailed ? (
        <Image
          src={currentSrc}
          alt={alt || "Product image"}
          className={`${className} transition-all duration-300 ease-out ${
            isLoaded ? "opacity-100 scale-100" : "opacity-0 scale-98"
          }`}
          unoptimized={shouldUnoptimize}
          onLoad={() => setIsLoaded(true)}
          onError={() => {
            if (!hasError) {
              setHasError(true);
            } else {
              setFallbackFailed(true);
            }
            setIsLoaded(true);
          }}
          {...rest}
        />
      ) : (
        /* Graceful Fallback UI when image files fail to load */
        <div
          role="img"
          aria-label={alt || "Image placeholder"}
          className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-100/80 p-4 text-center text-slate-400"
        >
          <AppIcon name="image-slash" className="text-2xl text-slate-300" aria-hidden="true" />
          <span className="text-[11px] font-medium text-slate-400 line-clamp-1">
            {alt || "Preview unavailable"}
          </span>
        </div>
      )}
    </div>
  );
});

EcomImage.displayName = "EcomImage";
