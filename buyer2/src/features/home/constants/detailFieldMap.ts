export type DetailFieldKey =
  | "identity"
  | "summaryDescription"
  | "rating"
  | "primaryStats"
  | "categories"
  | "tags"
  | "locationSummary"
  | "responseSummary"
  | "availabilitySummary"
  | "summaryActions";

const bannerFields = new Set<DetailFieldKey>([
  "identity",
  "summaryDescription",
  "rating",
  "primaryStats",
  "categories",
  "tags",
  "locationSummary",
  "responseSummary",
  "availabilitySummary",
  "summaryActions",
]);

export const isBannerField = (field: DetailFieldKey) => bannerFields.has(field);
export const shouldRenderInSidebar = (field: DetailFieldKey) => !isBannerField(field);
