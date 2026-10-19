import { AppError } from '../../../shared/base/AppError.js';

const formatUserProfileResponse = (user) => {
  if (!user) return null;
  const isEmailVerified = Boolean(user.email_verified);
  const isPhoneVerified = Boolean(user.phone_verified);
  const verificationStatus = user.seller_verification_status || (isEmailVerified ? 'verified' : 'unverified');

  return {
    ...user,
    email_verified: isEmailVerified,
    phone_verified: isPhoneVerified,
    seller_verification_status: verificationStatus,
    seller_account_status: user.seller_account_status || 'active'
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
