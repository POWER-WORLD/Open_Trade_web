const randomSegment = () => Math.random().toString(36).slice(2, 8).toUpperCase();

export const createUserId = () => `UR-${Date.now().toString().slice(-6)}-${randomSegment()}`;
export const create_user_id = createUserId;

export const createSellerId = () => `USR-${Date.now().toString().slice(-6)}-${randomSegment()}`;
export const create_seller_id = createSellerId;

export const createShopId = () => `SHP-${Date.now().toString().slice(-6)}-${randomSegment()}`;
export const create_shop_id = createShopId;

export const createProductId = () => `PRD-${Date.now().toString().slice(-6)}-${randomSegment()}`;
export const create_product_id = createProductId;

export const createServiceId = () => `SRV-${Date.now().toString().slice(-6)}-${randomSegment()}`;
export const create_service_id = createServiceId;

export const createReviewId = () => `REV-${Date.now().toString().slice(-6)}-${randomSegment()}`;
export const create_review_id = createReviewId;

export const createCouponId = () => `CPN-${Date.now().toString().slice(-6)}-${randomSegment()}`;
export const create_coupon_id = createCouponId;

export const createOfferId = () => `OFR-${Date.now().toString().slice(-6)}-${randomSegment()}`;
export const create_offer_id = createOfferId;
