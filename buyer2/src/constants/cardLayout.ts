export const SHOP_CARD_GRID_CLASS = "!grid-cols-1 sm:!grid-cols-2 lg:!grid-cols-3 xl:!grid-cols-3 2xl:!grid-cols-4 gap-4 sm:gap-5";

export const PROVIDER_CARD_GRID_CLASS = "!grid-cols-1 sm:!grid-cols-2 lg:!grid-cols-3 xl:!grid-cols-3 2xl:!grid-cols-4 gap-4 sm:gap-5";

export const PRODUCT_CARD_GRID_CLASS = "!grid-cols-1 sm:!grid-cols-2 lg:!grid-cols-3 xl:!grid-cols-3 2xl:!grid-cols-4 gap-4 sm:gap-5";

export const SERVICE_CARD_GRID_CLASS = "!grid-cols-1 sm:!grid-cols-2 lg:!grid-cols-3 xl:!grid-cols-3 2xl:!grid-cols-4 gap-4 sm:gap-5";

export const DENSE_CARD_GRID_CLASS = "!grid-cols-1 sm:!grid-cols-2 lg:!grid-cols-3 xl:!grid-cols-3 2xl:!grid-cols-4 gap-4 sm:gap-5";

export const DENSE_CARD_LIST_CLASS = "grid grid-cols-1 gap-4 sm:gap-5";

export const DENSE_CARD_CONTAINER_CLASS = "mx-auto w-full max-w-[1920px]";

export const MAIN_SECTION_SHELL_MAX_WIDTH_CLASS = "max-w-[1920px]";

export const TRENDING_SHELL_MAX_WIDTH_CLASS = "mx-auto w-full max-w-[1920px]";

export const getShopCardColumnCount = (width: number) => {
  if (width < 640) {
    return 1;
  }
  if (width < 1024) {
    return 2;
  }
  if (width < 1536) {
    return 3; // laptop display size: max 3 cards in a single row
  }
  return 4; // greater than laptop display size: max 4 cards in a single row
};

export const getProviderCardColumnCount = (width: number) => {
  return getShopCardColumnCount(width);
};

export const getProductCardColumnCount = (width: number) => {
  return getShopCardColumnCount(width);
};

export const getServiceCardColumnCount = (width: number) => {
  return getShopCardColumnCount(width);
};

export const getDenseCardColumnCount = (width: number) => {
  return getShopCardColumnCount(width);
};
