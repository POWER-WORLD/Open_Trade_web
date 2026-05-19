import type { ReactNode } from "react";

import { DENSE_CARD_CONTAINER_CLASS, DENSE_CARD_GRID_CLASS, DENSE_CARD_LIST_CLASS } from "@/constants/cardLayout";
import type { MainSectionViewMode } from "@/hooks/useMainSection";

export interface MainSectionCardsProps {
  children: ReactNode;
  className?: string;
  viewMode?: MainSectionViewMode;
}

export function MainSectionCards({ children, className = "", viewMode = "grid" }: MainSectionCardsProps) {
  const layoutClassName =
    viewMode === "list"
      ? `${DENSE_CARD_LIST_CLASS} [&>*]:min-w-0 [&>*]:w-full [&>*]:h-full`
      : `${DENSE_CARD_GRID_CLASS} [&>*]:min-w-0 [&>*]:w-full [&>*]:h-full`;

  return (
    <section className={`${DENSE_CARD_CONTAINER_CLASS} ${layoutClassName} ${className}`}>
      {children}
    </section>
  );
}