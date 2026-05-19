export const DENSE_CARD_GRID_CLASS = "grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6";

export const DENSE_CARD_LIST_CLASS = "grid grid-cols-1 gap-3";

export const DENSE_CARD_CONTAINER_CLASS = "mx-auto w-full max-w-[1920px]";

export const MAIN_SECTION_SHELL_MAX_WIDTH_CLASS = "max-w-[1920px]";

export const TRENDING_SHELL_MAX_WIDTH_CLASS = "mx-auto w-full max-w-[1920px]";

export const getDenseCardColumnCount = (width: number) => {
  if (width < 768) {
    return 1;
  }

  if (width < 1200) {
    return 3;
  }

  if (width < 1600) {
    return 5;
  }

  return 6;
};
