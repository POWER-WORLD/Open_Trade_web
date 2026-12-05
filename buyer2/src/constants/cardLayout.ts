const WIDE_CARD_GRID_COLS =
  "grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] sm:grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4 sm:gap-5";

const WIDE_FORCED_GRID_COLS =
  "!grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] sm:!grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4 sm:gap-5";

export const SHOP_CARD_GRID_CLASS = WIDE_FORCED_GRID_COLS;
export const PROVIDER_CARD_GRID_CLASS = WIDE_FORCED_GRID_COLS;
export const PRODUCT_CARD_GRID_CLASS = WIDE_FORCED_GRID_COLS;
export const SERVICE_CARD_GRID_CLASS = WIDE_FORCED_GRID_COLS;
export const DENSE_CARD_GRID_CLASS = WIDE_FORCED_GRID_COLS;

export const DENSE_CARD_LIST_CLASS = `grid ${WIDE_CARD_GRID_COLS}`;

export const DENSE_CARD_CONTAINER_CLASS = "@container mx-auto w-full max-w-[1920px]";

export const MAIN_SECTION_SHELL_MAX_WIDTH_CLASS = "max-w-[1920px]";

export const TRENDING_SHELL_MAX_WIDTH_CLASS = "@container mx-auto w-full max-w-[1920px]";

function getWideCardColumnCount(width: number): number {
  if (width < 768) return 1;
  if (width < 1024) return 2;
  if (width < 1360) return 3;
  return 4;
}

export const getShopCardColumnCount = getWideCardColumnCount;
export const getProviderCardColumnCount = getWideCardColumnCount;
export const getProductCardColumnCount = getWideCardColumnCount;
export const getServiceCardColumnCount = getWideCardColumnCount;
export const getDenseCardColumnCount = getWideCardColumnCount;
