import { AppError } from '../../../shared/base/AppError.js';
import { normalizeSocialLinks } from '../repositories/accountRepository.js';

const formatDateOnly = (value) => {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const text = String(value).trim();
  if (!text) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  if (/^\d{4}-\d{2}-\d{2}T/.test(text)) return text.slice(0, 10);
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString().slice(0, 10);
};

const formatUserProfileResponse = (user) => {
  if (!user) return null;
  const isEmailVerified = Boolean(user.email_verified);
  const isPhoneVerified = Boolean(user.phone_verified);
  const verificationStatus = user.seller_verification_status || (isEmailVerified ? 'verified' : 'unverified');
  const seller_full_name = user.seller_full_name || user.full_name || '';
  const seller_email = user.seller_email || user.email || '';
  const seller_phone_number = user.seller_phone_number || user.phone || '';
  const seller_alternate_contact_number = user.seller_alternate_contact_number || user.alternate_contact_number || '';
  const seller_short_bio = user.seller_short_bio || user.short_bio || '';
  const seller_date_of_birth = formatDateOnly(user.seller_date_of_birth ?? user.date_of_birth);
  const seller_gender = user.seller_gender || user.gender || null;
  const seller_nationality = user.seller_nationality || user.nationality || null;
  const personal_social_links = normalizeSocialLinks(
    user.personal_social_links ?? user.seller_social_media_links ?? user.social_media_links,
    5
  );
  const seller_personal_address =
    user.seller_personal_address && typeof user.seller_personal_address === 'object'
      ? user.seller_personal_address
      : user.personal_address && typeof user.personal_address === 'object'
        ? user.personal_address
        : {};

  return {
    user_id: user.user_id,
    seller_id: user.seller_id || user.user_id,
    seller_full_name,
    seller_email,
    seller_phone_number,
    seller_alternate_contact_number,
    seller_short_bio,
    personal_social_links,
    seller_social_media_links: personal_social_links,
    seller_personal_address,
    seller_profile_image: user.seller_profile_image || user.profile_photo_url || null,
    seller_date_of_birth,
    seller_gender,
    seller_nationality,
    email_verified: isEmailVerified,
    phone_verified: isPhoneVerified,
    seller_verification_status: verificationStatus,
    seller_account_status: user.seller_account_status || 'active',
    created_at: user.created_at || user.seller_created_at || null,
    updated_at: user.updated_at || user.seller_updated_at || null
  };
};

export class ProfileService {
  constructor({ accountRepository }) {
    this.accountRepository = accountRepository;
  }

  async getMyProfile({ user_id, seller_id }) {
    const user = await this.accountRepository.findUserByOwner(user_id, seller_id);
    if (!user) {
      throw new AppError(404, 'User not found');
    }
    return { profile: formatUserProfileResponse(user) };
  }

  async updateMyProfile({ user_id, seller_id, payload }) {
    const user = await this.accountRepository.findUserByOwner(user_id, seller_id);
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    const emailInput = payload.seller_email;
    if (emailInput && emailInput !== (user.seller_email || user.email)) {
      throw new AppError(
        400,
        'Email change requires OTP verification. Use /api/auth/request-contact-change-otp and /api/auth/verify-contact-change-otp.'
      );
    }

    const phoneInput = payload.seller_phone_number;
    if (phoneInput && phoneInput !== (user.seller_phone_number || user.phone)) {
      throw new AppError(
        400,
        'Phone change requires OTP verification. Use /api/auth/request-contact-change-otp and /api/auth/verify-contact-change-otp.'
      );
    }

    const updatedUser = await this.accountRepository.updateSellerUserProfile(user_id, payload);
    try {
      const { SellerShop } = await import('../entities/SellerShopEntity.js');
      const { dispatchSyncEvent } = await import('../../../shared/utils/eventDispatcher.js');
      const resolvedSellerId = updatedUser.seller_id || updatedUser.user_id;
      const shop = await SellerShop.findOne({ seller_id: resolvedSellerId }).lean();
      if (shop?.shop_id) {
        dispatchSyncEvent('ShopUpdated', shop.shop_id);
      }
    } catch (_) {}

    return {
      message: 'Profile updated successfully',
      profile: formatUserProfileResponse(updatedUser)
    };
  }

  async getMyPaymentDetails({ user_id, seller_id }) {
    const user = await this.accountRepository.findUserByOwner(user_id, seller_id);
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    const paymentDetails = await this.accountRepository.getSellerUserPaymentDetails(seller_id);
    return { paymentDetails: paymentDetails || {} };
  }

  async updateMyPaymentDetails({ user_id, seller_id, payload }) {
    const user = await this.accountRepository.findUserByOwner(user_id, seller_id);
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    const normalizedPayload = {
      bankAccounts: Array.isArray(payload.bankAccounts) ? payload.bankAccounts : [],
      upi: payload.upi || {},
      paypal: payload.paypal || {}
    };

    const updatedPayment = await this.accountRepository.updateSellerUserPaymentDetails(seller_id, normalizedPayload);

    return {
      message: 'Payment details updated successfully',
      paymentDetails: updatedPayment || normalizedPayload
    };
  }

  async clearMyPaymentDetails({ user_id, seller_id }) {
    const user = await this.accountRepository.findUserByOwner(user_id, seller_id);
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    await this.accountRepository.clearSellerUserPaymentDetails(seller_id);

    return {
      message: 'Payment details cleared successfully',
      paymentDetails: {}
    };
  }
}
