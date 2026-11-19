import { memo, type ReactNode } from "react";

import { DefaultHeroBanner, type DefaultHeroBannerProps } from "@/features/home/components/DefaultHeroBanner";

export interface HeroBannerShellProps extends DefaultHeroBannerProps {
  children?: ReactNode;
  className?: string;
  ariaLabel?: string;
}

export const HeroBannerShell = memo(function HeroBannerShell({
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
});

export default HeroBannerShell;
