 /**
 * Breadcrumbs — Production accessible breadcrumbs navigation.
 *
 * Implements W3C WAI-ARIA breadcrumb pattern (<nav aria-label="Breadcrumb">,
 * structured <ol>, aria-current="page"), responsive mobile truncation,
 * text truncation for long leaf titles, and accessible keyboard focus states.
 */
"use client";

import Link from "next/link";
import { memo, useMemo } from "react";
import { AppIcon } from "@/components/ui/AppIcon";

export type BreadcrumbItem = string | { label: string; href?: string };

export type BreadcrumbsProps = {
  items: BreadcrumbItem[];
  className?: string;
  showHomeIcon?: boolean;
};

export const Breadcrumbs = memo(function Breadcrumbs({
  items,
  className = "",
  showHomeIcon = true,
}: BreadcrumbsProps) {
  const normalizedItems = useMemo(
    () =>
      (items ?? []).map((item) =>
        typeof item === "string" ? { label: item, href: undefined } : item,
      ),
    [items],
  );

  if (!items || items.length === 0) {
    return null;
  }

  const total = normalizedItems.length;

  return (
    <nav aria-label="Breadcrumb" className={`min-w-0 ${className}`}>
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        {normalizedItems.map((item, index) => {
          const isFirst = index === 0;
          const isLast = index === total - 1;
          const isIntermediate = !isFirst && !isLast && total > 3;
          const isHome = isFirst && item.label.toLowerCase() === "home";

          return (
            <li
              key={`${item.label}-${index}`}
              className={`inline-flex items-center gap-1.5 min-w-0 ${
                isIntermediate ? "hidden sm:inline-flex" : ""
              }`}
            >
              {/* Separator */}
              {!isFirst && (
                <AppIcon
                  name="angle-right" className="text-[10px] text-slate-400 flex-shrink-0"
                  aria-hidden="true" />
              )}

              {/* Collapsed indicator on mobile when intermediate items are hidden */}
              {isFirst && total > 3 && (
                <span
                  aria-hidden="true"
                  className="sm:hidden text-slate-400 select-none text-[10px]"
                >
                  <AppIcon name="ellipsis" className="mr-1" />
                </span>
              )}

              {/* Item Content */}
              {isLast ? (
                <span
                  aria-current="page"
                  className="font-bold text-slate-800 truncate max-w-[140px] xs:max-w-[200px] sm:max-w-[280px] md:max-w-none"
                  title={item.label}
                >
                  {item.label}
                </span>
              ) : item.href ? (
                <Link
                  href={item.href}
                  className="inline-flex items-center transition hover:text-amber-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md px-1 py-0.5"
                >
                  {isHome && showHomeIcon && (
                    <AppIcon name="house" className="text-[10px] mr-1 text-slate-400" aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                </Link>
              ) : (
                <span className="inline-flex items-center text-slate-500">
                  {isHome && showHomeIcon && (
                    <AppIcon name="house" className="text-[10px] mr-1 text-slate-400" aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
});

Breadcrumbs.displayName = "Breadcrumbs";
