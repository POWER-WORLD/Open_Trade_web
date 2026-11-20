export type EntityType = "shop" | "product" | "service" | "provider";

export type ReviewData = {
  review_id: string;
  _id?: string;
  shop_id?: string;
  seller_id?: string;
  product_id?: string;
  service_id?: string;
  review_entity_type: EntityType;
  review_entity_id: string;
  buyer_id: string;
  reviewer_id?: string;
  reviewer_name: string;
  order_id?: string;
  booking_id?: string;
  review_rating: number;
  review_title: string;
  review_description: string;
  review_images: string[];
  review_status: string;
  is_verified_purchase: boolean;
  is_edited: boolean;
  helpful_count: number;
  unhelpful_count: number;
  response?: {
    text: string;
    responded_by: string;
    responded_at: string | null;
  };
  createdAt: string;
  updatedAt: string;
};

export type RatingBreakdownMap = Record<number, number>;

export type RatingStats = {
  average_rating: number;
  total_reviews: number;
  rating_breakdown: RatingBreakdownMap;
};

export type RatingBreakdownItem = {
  stars: number;
  count: number;
  percentage: number;
};

export type ReviewsPaginated = {
  reviews: ReviewData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
