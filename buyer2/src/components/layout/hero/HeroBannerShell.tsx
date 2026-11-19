import type { ReactNode } from "react";

import { DefaultHeroBanner, type DefaultHeroBannerProps } from "@/features/home/components/DefaultHeroBanner";

export interface HeroBannerShellProps extends DefaultHeroBannerProps {
  children?: ReactNode;
  className?: string;
  ariaLabel?: string;
}

export function HeroBannerShell({
  children,
  className = "",
  ariaLabel = "Marketplace Featured Hero Banner",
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
      <DefaultHeroBanner {...bannerProps} />
    </div>
  );
}

export default HeroBannerShell;
