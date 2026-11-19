export const SHOP_CARD_GRID_CLASS = "!grid-cols-1 sm:!grid-cols-2 md:!grid-cols-3 lg:!grid-cols-4 xl:!grid-cols-5 gap-4 sm:gap-5";

export const PROVIDER_CARD_GRID_CLASS = "!grid-cols-1 sm:!grid-cols-2 md:!grid-cols-3 lg:!grid-cols-4 xl:!grid-cols-5 gap-4 sm:gap-5";

export const PRODUCT_CARD_GRID_CLASS = "!grid-cols-1 sm:!grid-cols-2 md:!grid-cols-3 lg:!grid-cols-4 xl:!grid-cols-5 gap-4 sm:gap-5";

export const SERVICE_CARD_GRID_CLASS = "!grid-cols-1 sm:!grid-cols-2 md:!grid-cols-3 lg:!grid-cols-4 xl:!grid-cols-5 gap-4 sm:gap-5";

export const DENSE_CARD_GRID_CLASS = "!grid-cols-1 sm:!grid-cols-2 md:!grid-cols-3 lg:!grid-cols-4 xl:!grid-cols-5 gap-4 sm:gap-5";

export const DENSE_CARD_LIST_CLASS = "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5";

export const DENSE_CARD_CONTAINER_CLASS = "@container mx-auto w-full max-w-[1920px]";

export const MAIN_SECTION_SHELL_MAX_WIDTH_CLASS = "max-w-[1920px]";

export const TRENDING_SHELL_MAX_WIDTH_CLASS = "@container mx-auto w-full max-w-[1920px]";

export const getShopCardColumnCount = (width: number): number => {
  if (width < 640) {
    return 1;
  }
  if (width < 768) {
    return 2;
  }
  if (width < 1024) {
    return 3;
  }
  if (width < 1280) {
    return 4;
  }
  return 5;
};

export const getProviderCardColumnCount = (width: number): number => {
  return getShopCardColumnCount(width);
};

export const getProductCardColumnCount = (width: number): number => {
  return getShopCardColumnCount(width);
};

export const getServiceCardColumnCount = (width: number): number => {
  return getShopCardColumnCount(width);
};

export const getDenseCardColumnCount = (width: number): number => {
  return getShopCardColumnCount(width);
};

