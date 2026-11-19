import { memo, type ReactNode } from "react";

import { DENSE_CARD_CONTAINER_CLASS, DENSE_CARD_LIST_CLASS } from "@/constants/cardLayout";

export interface MainSectionCardsProps {
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}

export const MainSectionCards = memo(function MainSectionCards({
  children,
  className = "",
  ariaLabel = "Marketplace Catalog Grid",
}: MainSectionCardsProps) {
  const layoutClassName = `${DENSE_CARD_LIST_CLASS} items-stretch [&>*]:min-w-0 [&>*]:w-full [&>*]:h-full [&>*]:flex [&>*]:flex-col`;

  return (
    <section
      role="region"
      aria-label={ariaLabel}
      className={`${DENSE_CARD_CONTAINER_CLASS} ${layoutClassName} ${className}`.trim()}
    >
      {children}
    </section>
  );
});

MainSectionCards.displayName = "MainSectionCards";

export default MainSectionCards;
