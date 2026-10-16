import type { ReactNode } from "react";

import { DENSE_CARD_CONTAINER_CLASS, DENSE_CARD_LIST_CLASS } from "@/constants/cardLayout";

export interface MainSectionCardsProps {
  children: ReactNode;
  className?: string;
}

export function MainSectionCards({ children, className = "" }: MainSectionCardsProps) {
  const layoutClassName = `${DENSE_CARD_LIST_CLASS} [&>*]:min-w-0 [&>*]:w-full [&>*]:h-full`;

  return (
    <section className={`${DENSE_CARD_CONTAINER_CLASS} ${layoutClassName} ${className}`}>
      {children}
    </section>
  );
}