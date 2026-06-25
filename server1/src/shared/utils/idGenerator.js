const randomSegment = () => Math.random().toString(36).slice(2, 8).toUpperCase();

export const createUserId = () => `UR-${Date.now().toString().slice(-6)}-${randomSegment()}`;

export const createSellerId = () => `USR-${Date.now().toString().slice(-6)}-${randomSegment()}`;

export const createShopId = () => `SHP-${Date.now().toString().slice(-6)}-${randomSegment()}`;

export const createProductId = () => `PRD-${Date.now().toString().slice(-6)}-${randomSegment()}`;

export const createServiceId = () => `SRV-${Date.now().toString().slice(-6)}-${randomSegment()}`;

export const createReviewId = () => `REV-${Date.now().toString().slice(-6)}-${randomSegment()}`;

export const createCouponId = () => `CPN-${Date.now().toString().slice(-6)}-${randomSegment()}`;

export const createOfferId = () => `OFR-${Date.now().toString().slice(-6)}-${randomSegment()}`;
