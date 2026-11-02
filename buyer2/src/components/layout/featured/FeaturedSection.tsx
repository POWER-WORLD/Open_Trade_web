"use client";

import { Children, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { DENSE_CARD_CONTAINER_CLASS, getDenseCardColumnCount, getShopCardColumnCount } from "@/constants/cardLayout";

const getVisibleColumnCount = (width: number, isShop = false) => {
  if (isShop) {
    return getShopCardColumnCount(width);
  }
  return getDenseCardColumnCount(width);
};

const chunkCards = (nodes: ReactNode[], size: number) => {
  if (size <= 0) {
    return [nodes];
  }

  const chunks: ReactNode[][] = [];

  for (let index = 0; index < nodes.length; index += size) {
    chunks.push(nodes.slice(index, index + size));
  }

  return chunks;
};

const getPageLayout = (cardCount: number, maxColumns: number) => {
  if (cardCount <= 0) {
    return { rows: 1, columns: 1 };
  }

  if (cardCount <= maxColumns) {
    return { rows: 1, columns: cardCount };
  }

  return {
    rows: 2,
    columns: Math.min(maxColumns, Math.ceil(cardCount / 2)),
  };
};

type FeaturedSectionProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  isShopSection?: boolean;
};

export function FeaturedSection({ title, subtitle, children, isShopSection = false }: FeaturedSectionProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [activePage, setActivePage] = useState(0);
  const [visibleColumns, setVisibleColumns] = useState(1);
  const cardNodes = useMemo(() => Children.toArray(children), [children]);

  useEffect(() => {
    const element = viewportRef.current;

    if (!element) {
      return;
    }

    const syncColumns = () => {
      setVisibleColumns(getVisibleColumnCount(element.clientWidth, isShopSection));
    };

    syncColumns();

    const observer = new ResizeObserver(() => {
      syncColumns();
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [isShopSection]);

  const cardsPerPage = Math.max(2, visibleColumns * 2);
  const pages = useMemo(() => chunkCards(cardNodes, cardsPerPage), [cardNodes, cardsPerPage]);
  const totalPages = pages.length;
  const hasCards = cardNodes.length > 0;
  const safeActivePage = Math.max(0, Math.min(activePage, totalPages - 1));
  const canMoveLeft = safeActivePage > 0;
  const canMoveRight = safeActivePage < totalPages - 1;
  const shouldShowControls = totalPages > 1;

  return (
    <section className="space-y-4 sm:space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">{title}</h2>
          {subtitle ? <p className="text-sm text-slate-600 sm:text-base">{subtitle}</p> : null}
        </div>

        {shouldShowControls ? (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label={`Show previous ${title.toLowerCase()} cards`}
              onClick={() => setActivePage(Math.max(0, safeActivePage - 1))}
              disabled={!canMoveLeft}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <i className="fa-solid fa-chevron-left text-xs" />
            </button>
            <button
              type="button"
              aria-label={`Show next ${title.toLowerCase()} cards`}
              onClick={() => setActivePage(Math.min(totalPages - 1, safeActivePage + 1))}
              disabled={!canMoveRight}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <i className="fa-solid fa-chevron-right text-xs" />
            </button>
          </div>
        ) : null}
      </header>

      <div ref={viewportRef} className={`${DENSE_CARD_CONTAINER_CLASS} overflow-hidden`}>
        {hasCards ? (
          <div
            className="flex transition-transform duration-300 ease-out"
            style={{
              transform: `translateX(-${safeActivePage * 100}%)`,
            }}
          >
            {pages.map((pageCards, pageIndex) => {
              const layout = getPageLayout(pageCards.length, visibleColumns);

              return (
                <div key={`${title}-page-${pageIndex}`} className="min-w-full">
                  <div
                    className="grid gap-3"
                    style={{
                      gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`,
                      gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))`,
                    }}
                  >
                    {pageCards}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-500 sm:text-sm">
            No featured items available in this section right now.
          </div>
        )}
      </div>
    </section>
  );
}
