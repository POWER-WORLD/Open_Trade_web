import { AppError } from '../../../shared/base/AppError.js';

export class ProfileService {
  constructor({ accountRepository, mappers }) {
    this.accountRepository = accountRepository;
    this.mappers = mappers;
  }

  async getMyProfile({ userId, sellerId }) {
    const user = await this.accountRepository.findUserByOwner(userId, sellerId);
    if (!user) {
      throw new AppError(404, 'User not found');
    }
    return { profile: this.mappers.mapProfileInfo(user) };
  }

  async updateMyProfile({ userId, sellerId, payload }) {
    const user = await this.accountRepository.findUserByOwner(userId, sellerId);
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    if (payload.emailAddress && payload.emailAddress !== user.email) {
      throw new AppError(
        400,
        'Email change requires OTP verification. Use /api/auth/request-contact-change-otp and /api/auth/verify-contact-change-otp.'
      );
    }

    if (payload.phoneNumber && payload.phoneNumber !== user.phone) {
      throw new AppError(
        400,
        'Phone change requires OTP verification. Use /api/auth/request-contact-change-otp and /api/auth/verify-contact-change-otp.'
      );
    }

    const updatedUser = await this.accountRepository.updateSellerUserProfile(userId, payload);
    try {
      const { SellerShop } = await import('../entities/SellerShopEntity.js');
      const { dispatchSyncEvent } = await import('../../../shared/utils/eventDispatcher.js');
      const resolvedSellerId = updatedUser.seller_id || updatedUser.user_id;
      const shop = await SellerShop.findOne({
        $or: [{ sellerId: resolvedSellerId }, { sellerUserId: userId }, { sellerId: userId }]
      }).lean();
      if (shop?.shopId) {
        dispatchSyncEvent('ShopUpdated', shop.shopId);
      }
    } catch (_) {}

    return {
      message: 'Profile updated successfully',
      profile: this.mappers.mapProfileInfo(updatedUser)
    };
  }

  async getMyPaymentDetails({ userId, sellerId }) {
    const user = await this.accountRepository.findUserByOwner(userId, sellerId);
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    const paymentDetails = await this.accountRepository.getSellerUserPaymentDetails(sellerId);
    return { paymentDetails: paymentDetails || {} };
  }

  async updateMyPaymentDetails({ userId, sellerId, payload }) {
    const user = await this.accountRepository.findUserByOwner(userId, sellerId);
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    const normalizedPayload = {
      bankAccounts: Array.isArray(payload.bankAccounts) ? payload.bankAccounts : [],
      upi: payload.upi || {},
      paypal: payload.paypal || {}
    };

    const updatedPayment = await this.accountRepository.updateSellerUserPaymentDetails(sellerId, normalizedPayload);

    return {
      message: 'Payment details updated successfully',
      paymentDetails: updatedPayment || normalizedPayload
    };
  }

  async clearMyPaymentDetails({ userId, sellerId }) {
    const user = await this.accountRepository.findUserByOwner(userId, sellerId);
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    await this.accountRepository.clearSellerUserPaymentDetails(sellerId);

    return {
      message: 'Payment details cleared successfully',
      paymentDetails: {}
    };
  }
}
