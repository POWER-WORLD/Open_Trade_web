"use client";

import Image from "next/image";
import type { ImageProps } from "next/image";
import { useEffect, useState } from "react";

type EcomImageProps = Omit<ImageProps, "onError" | "onLoad"> & {
  fallbackSrc?: string;
  wrapperClassName?: string;
  showSkeletonWhileLoading?: boolean;
};

const DEFAULT_FALLBACK = "/images/placeholder-product.svg";

/**
 * EcomImage — Production-grade image component modeled on major ecommerce platforms.
 * Provides progressive shimmer skeleton loading, smooth fade-in, and automatic
 * error recovery with zero cumulative layout shift (CLS).
 */
export function EcomImage({
  src,
  alt,
  className = "",
  wrapperClassName = "",
  fallbackSrc = DEFAULT_FALLBACK,
  showSkeletonWhileLoading = true,
  unoptimized,
  ...rest
}: EcomImageProps) {
  const [currentSrc, setCurrentSrc] = useState(src || fallbackSrc);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setCurrentSrc(src || fallbackSrc);
    setIsLoaded(false);
    setHasError(false);
  }, [src, fallbackSrc]);

  const isRemote = typeof currentSrc === "string" && (currentSrc.startsWith("http://") || currentSrc.startsWith("https://"));
  const shouldUnoptimize = unoptimized ?? isRemote;

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${
        showSkeletonWhileLoading && !isLoaded ? "bg-slate-100/90 animate-pulse" : "bg-slate-50"
      } ${wrapperClassName}`}
    >
      <Image
        src={currentSrc}
        alt={alt || "Product image"}
        className={`${className} transition-opacity duration-300 ${isLoaded ? "opacity-100" : "opacity-0"}`}
        unoptimized={shouldUnoptimize}
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          if (!hasError && currentSrc !== fallbackSrc) {
            setHasError(true);
            setCurrentSrc(fallbackSrc);
          }
          setIsLoaded(true);
        }}
        {...rest}
      />
    </div>
  );
}
