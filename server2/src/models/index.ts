// Barrel exports for buyer MongoDB models (opentrade_buyer_db)
// Note: Active Cart and Buyer Address models are stored in Neon PostgreSQL.

export { BuyerProfileModel } from './buyerProfile.model';
export type { BuyerProfile, BuyerProfileDocument } from './buyerProfile.model';

export { BuyerReviewModel } from './review.model';
export type { Review, ReviewDocument } from './review.model';

export { WishlistProductModel, WishlistServiceModel } from './wishlist.model';
export type { WishlistProduct, WishlistService } from './wishlist.model';

export { BuyerActivityLogModel } from './buyerActivityLog.model';
export type { BuyerActivityLog, BuyerActivityLogDocument } from './buyerActivityLog.model';

export { BuyerSessionModel } from './buyerSession.model';
export type { BuyerSession, BuyerSessionDocument } from './buyerSession.model';

export { BuyerSecurityLogModel } from './buyerSecurityLog.model';
export type { BuyerSecurityLog, BuyerSecurityLogDocument } from './buyerSecurityLog.model';

// NOTE: EmailVerificationOtpModel (email_verification_otps collection) was removed.
// Consolidated OTP strategy: otp_verifications (MongoDB) for email OTPs,
// Neon PostgreSQL otps table for phone/legacy key-based OTPs.
// Active service: otp.service.ts → OtpVerificationModel only.
export { OtpVerificationModel } from './otpVerification.model';
export type { OtpVerification, OtpVerificationDocument } from './otpVerification.model';

