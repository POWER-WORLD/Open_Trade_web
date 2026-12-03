/**
 * CardWrapper — Universal card surface primitive with standardized elevation,
 * accessible interactive focus outlines, and semantic HTML tag rendering.
 */
import { forwardRef, memo, type ElementType, type HTMLAttributes, type ReactNode } from "react";

export type CardHoverEffect = "lift" | "glow" | "subtle" | "none";
export type CardSurfaceVariant = "default" | "none";

export const CARD_SURFACE_CLASS =
  "flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs";

export const CARD_PRIMARY_CTA_CLASS =
  "inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 text-xs sm:text-sm font-bold text-slate-950 shadow-xs transition-all duration-200 hover:brightness-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:cursor-wait disabled:opacity-80";

export type CardWrapperProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  interactive?: boolean;
  hoverEffect?: CardHoverEffect;
  surface?: CardSurfaceVariant;
};

const HOVER_EFFECT_MAP: Record<CardHoverEffect, string> = {
  lift: "transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md hover:shadow-amber-500/10",
  glow: "transition-all duration-200 hover:shadow-lg hover:shadow-amber-500/10 hover:border-amber-300",
  subtle: "transition-all duration-200 hover:border-slate-300 hover:shadow-sm",
  none: "",
};

export const CardWrapper = memo(
  forwardRef<HTMLDivElement, CardWrapperProps>(
    (
      {
        children,
        className = "",
        as: Component = "article",
        interactive = false,
        hoverEffect = "none",
        surface = "none",
        tabIndex,
        ...rest
      },
      ref,
    ) => {
      const isInteractive = interactive || typeof rest.onClick === "function" || tabIndex !== undefined;
      const surfaceClass = surface === "default" ? CARD_SURFACE_CLASS : "";
      const hoverClass = HOVER_EFFECT_MAP[hoverEffect];
      const interactiveClasses = isInteractive
        ? "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
        : "";

      return (
        <Component
          ref={ref}
          tabIndex={tabIndex ?? (interactive ? 0 : undefined)}
          className={`${surfaceClass} ${interactiveClasses} ${hoverClass} ${className}`.trim()}
          {...rest}
        >
          {children}
        </Component>
      );
    },
  ),
);

CardWrapper.displayName = "CardWrapper";
