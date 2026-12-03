const SHARED_RESPONSIVE_GRID_COLS =
  "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5";

const SHARED_FORCED_GRID_COLS =
  "!grid-cols-1 sm:!grid-cols-2 md:!grid-cols-3 lg:!grid-cols-4 xl:!grid-cols-5 gap-4 sm:gap-5";

const WIDE_FORCED_GRID_COLS =
  "!grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] sm:!grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4 sm:gap-5";

export const SHOP_CARD_GRID_CLASS = WIDE_FORCED_GRID_COLS;
export const PROVIDER_CARD_GRID_CLASS = SHARED_FORCED_GRID_COLS;
export const PRODUCT_CARD_GRID_CLASS = SHARED_FORCED_GRID_COLS;
export const SERVICE_CARD_GRID_CLASS = WIDE_FORCED_GRID_COLS;
export const DENSE_CARD_GRID_CLASS = SHARED_FORCED_GRID_COLS;

export const DENSE_CARD_LIST_CLASS = `grid ${SHARED_RESPONSIVE_GRID_COLS}`;

export const DENSE_CARD_CONTAINER_CLASS = "@container mx-auto w-full max-w-[1920px]";

export const MAIN_SECTION_SHELL_MAX_WIDTH_CLASS = "max-w-[1920px]";

export const TRENDING_SHELL_MAX_WIDTH_CLASS = "@container mx-auto w-full max-w-[1920px]";

function getGridColumnCount(width: number): number {
  if (width < 640) return 1;
  if (width < 768) return 2;
  if (width < 1024) return 3;
  if (width < 1280) return 4;
  return 5;
}

function getWideCardColumnCount(width: number): number {
  if (width < 768) return 1;
  if (width < 1024) return 2;
  if (width < 1360) return 3;
  return 4;
}

export const getShopCardColumnCount = getWideCardColumnCount;
export const getProviderCardColumnCount = getGridColumnCount;
export const getProductCardColumnCount = getGridColumnCount;
export const getServiceCardColumnCount = getWideCardColumnCount;
export const getDenseCardColumnCount = getGridColumnCount;
