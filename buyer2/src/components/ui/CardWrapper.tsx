/**
 * CardWrapper — Universal card surface primitive with responsive elevation,
 * accessible interactive focus outlines, and semantic HTML tag rendering.
 */
import { forwardRef, memo, type ElementType, type HTMLAttributes, type ReactNode } from "react";

export type CardHoverEffect = "lift" | "glow" | "subtle" | "none";

export type CardWrapperProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  interactive?: boolean;
  hoverEffect?: CardHoverEffect;
};

const HOVER_EFFECT_MAP: Record<CardHoverEffect, string> = {
  lift: "transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
  glow: "transition-all duration-300 hover:shadow-lg hover:shadow-amber-500/10 hover:border-amber-300",
  subtle: "transition-all duration-200 hover:border-slate-300 hover:shadow-xs",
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
        tabIndex,
        ...rest
      },
      ref,
    ) => {
      const isInteractive = interactive || typeof rest.onClick === "function" || tabIndex !== undefined;
      const hoverClass = HOVER_EFFECT_MAP[hoverEffect];
      const interactiveClasses = isInteractive
        ? "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
        : "";

      return (
        <Component
          ref={ref}
          tabIndex={tabIndex ?? (interactive ? 0 : undefined)}
          className={`${interactiveClasses} ${hoverClass} ${className}`}
          {...rest}
        >
          {children}
        </Component>
      );
    },
  ),
);

CardWrapper.displayName = "CardWrapper";
