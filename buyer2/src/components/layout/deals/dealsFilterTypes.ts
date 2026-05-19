export type DealsSortBy = "discount_desc" | "rating_desc" | "price_low_high" | "price_high_low";

export type DealsFilterState = {
  searchQuery: string;
  minDiscount: number;
  minRating: number;
  showAvailableOnly: boolean;
  sortBy: DealsSortBy;
};

export const DEFAULT_DEALS_FILTERS: DealsFilterState = {
  searchQuery: "",
  minDiscount: 40,
  minRating: 0,
  showAvailableOnly: false,
  sortBy: "discount_desc",
};
