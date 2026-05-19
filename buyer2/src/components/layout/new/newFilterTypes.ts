export type NewSortBy = "newest" | "rating_desc" | "price_low_high" | "price_high_low";

export type NewFilterState = {
  searchQuery: string;
  minRating: number;
  showAvailableOnly: boolean;
  sortBy: NewSortBy;
};

export const DEFAULT_NEW_FILTERS: NewFilterState = {
  searchQuery: "",
  minRating: 0,
  showAvailableOnly: false,
  sortBy: "newest",
};
