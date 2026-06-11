import bcrypt from 'bcryptjs';
import { AppError } from '../../../shared/base/AppError.js';
import { dispatchSyncEvent } from '../../../shared/utils/eventDispatcher.js';

const normalizeToArray = (...values) => {
  const normalized = values.flatMap((value) => {
    if (Array.isArray(value)) {
      return value;
    }
    if (typeof value === 'string' && value.trim()) {
      return [value.trim()];
    }
    return [];
  });

  return Array.from(new Set(normalized.map((value) => String(value).trim()).filter(Boolean)));
};

export class AuthService {
  constructor({
    identityRepository,
    otpService,
    tokenService,
    idGenerator,
    mappers,
    sellerCategorySet,
    sellerSubcategorySet
  }) {
    this.identityRepository = identityRepository;
    this.otpService = otpService;
    this.tokenService = tokenService;
    this.idGenerator = idGenerator;
    this.mappers = mappers;
    this.sellerCategorySet = sellerCategorySet;
    this.sellerSubcategorySet = sellerSubcategorySet;
  }

  async registerSeller(payload) {
    const {
      fullName,
      email,
      phone,
      password,
      spaceName,
      spaceType,
      categories = [],
      subcategories = []
    } = payload;
    const normalizedPhone = typeof phone === 'string' && phone.trim() ? phone.trim() : null;

    const existingByEmail = await this.identityRepository.findUserByEmail(email);
    if (existingByEmail) {
      throw new AppError(409, 'Email already registered');
    }

    if (normalizedPhone) {
      const existingByPhone = await this.identityRepository.findUserByPhone(normalizedPhone);
      if (existingByPhone) {
        throw new AppError(409, 'Phone already registered');
      }
    }

    const userId = this.idGenerator.createUserId();
    const sellerId = this.idGenerator.createSellerId();
    const shopId = this.idGenerator.createShopId();
    const passwordHash = await bcrypt.hash(password, 12);

    const createdUser = await this.identityRepository.createSellerUser({
      userId,
      sellerId,
      fullName,
      email,
      phone: normalizedPhone,
      passwordHash,
      emailVerified: false,
      phoneVerified: normalizedPhone ? false : true
    });

    const normalizedCategories = normalizeToArray(categories).filter((value) => this.sellerCategorySet.has(value));
    const categoriesForShop = normalizedCategories;

    const explicitSubcategories = normalizeToArray(subcategories);
    const normalizedSubcategories = explicitSubcategories.filter((value) => this.sellerSubcategorySet.has(value));

    if (categoriesForShop.length === 0) {
      throw new AppError(400, 'Invalid category values');
    }

    if (explicitSubcategories.length > 0 && normalizedSubcategories.length === 0) {
      throw new AppError(400, 'Invalid subcategory values');
    }

    await this.identityRepository.createSellerShop({
      shopId,
      userId,
      sellerId,
      spaceName,
      spaceType,
      categories: categoriesForShop,
      subcategories: normalizedSubcategories,
      businessEmail: email,
      businessPhone: normalizedPhone
    });

    dispatchSyncEvent('ShopUpdated', shopId);

    const emailOtp = await this.otpService.issueOtp({
      identifier: email,
      purpose: 'registration_email',
      metadata: { userId }
    });

    const phoneOtp = normalizedPhone
      ? await this.otpService.issueOtp({
          identifier: normalizedPhone,
          purpose: 'registration_phone',
          metadata: { userId }
        })
      : null;

    return {
      statusCode: 201,
      body: {
        message: normalizedPhone
          ? 'Registration successful. Verify email/phone with OTP.'
          : 'Registration successful. Verify email with OTP.',
        ids: {
          user_id: createdUser.user_id,
          shop_id: shopId
        },
        otp: {
          email: emailOtp,
          ...(phoneOtp ? { phone: phoneOtp } : {})
        }
      }
    };
  }

  async loginSeller(payload) {
    const { emailOrPhone, password } = payload;

    const user = await this.identityRepository.findUserByEmailOrPhone(emailOrPhone);
    if (!user) {
      throw new AppError(401, 'Invalid credentials');
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new AppError(401, 'Invalid credentials');
    }

    const resolvedSellerId = user.seller_id || user.user_id;
    const shop = await this.identityRepository.findShopByUserId(user.user_id, resolvedSellerId);
    if (!shop) {
      throw new AppError(404, 'Shop not found for this account');
    }

    const token = this.tokenService.signAccessToken({
      user_id: user.user_id,
      seller_id: user.seller_id || shop.seller_id || resolvedSellerId,
      shop_id: shop.shop_id
    });
    const sessionExpiresAt = this.tokenService.getAccessTokenExpiresAt(token);

    return {
      token,
      sessionExpiresAt,
      seller: this.mappers.mapSellerPayload({ user, shop })
    };
  }

  async verifyRegistrationOtp(payload) {
    const { email, phone, otp, emailOtp, phoneOtp } = payload;

    if (email && phone && emailOtp && phoneOtp) {
      const userByEmail = await this.identityRepository.findUserByEmail(email);
      const userByPhone = await this.identityRepository.findUserByPhone(phone);

      if (!userByEmail || !userByPhone || userByEmail.user_id !== userByPhone.user_id) {
        throw new AppError(404, 'User not found for provided email/phone');
      }

      const emailCheck = await this.otpService.verifyOtpCode({
        identifier: email,
        purpose: 'registration_email',
        otp: emailOtp
      });
      if (!emailCheck.valid) {
        throw new AppError(400, `Email OTP ${emailCheck.reason}`);
      }

      const phoneCheck = await this.otpService.verifyOtpCode({
        identifier: phone,
        purpose: 'registration_phone',
        otp: phoneOtp
      });
      if (!phoneCheck.valid) {
        throw new AppError(400, `Phone OTP ${phoneCheck.reason}`);
      }

      const updatedUser = await this.identityRepository.setUserVerificationFlags({
        userId: userByEmail.user_id,
        emailVerified: true,
        phoneVerified: true
      });

      const resolvedSellerId = updatedUser.seller_id || updatedUser.user_id;
      const shop = await this.identityRepository.findShopByUserId(updatedUser.user_id, resolvedSellerId);
      
      if (shop) {
        dispatchSyncEvent('ShopUpdated', shop.shop_id);
      }

      const token = this.tokenService.signAccessToken({
        user_id: updatedUser.user_id,
        seller_id: updatedUser.seller_id || shop.seller_id || resolvedSellerId,
        shop_id: shop.shop_id
      });
      const sessionExpiresAt = this.tokenService.getAccessTokenExpiresAt(token);

      return {
        message: 'Email and phone OTP verified successfully',
        token,
        sessionExpiresAt,
        seller: this.mappers.mapSellerPayload({ user: updatedUser, shop })
      };
    }

    let user = null;
    let emailVerified = null;
    let phoneVerified = null;

    if (email) {
      const check = await this.otpService.verifyOtpCode({ identifier: email, purpose: 'registration_email', otp });
      if (!check.valid) {
        throw new AppError(400, check.reason);
      }
      const found = await this.identityRepository.findUserByEmail(email);
      if (found) {
        user = found;
        emailVerified = true;
      }
    }

    if (phone) {
      const check = await this.otpService.verifyOtpCode({ identifier: phone, purpose: 'registration_phone', otp });
      if (!check.valid) {
        throw new AppError(400, check.reason);
      }
      const found = await this.identityRepository.findUserByPhone(phone);
      if (found) {
        user = found;
        phoneVerified = true;
      }
    }

    if (!user) {
      throw new AppError(404, 'User not found for provided email/phone');
    }

    const updatedUser = await this.identityRepository.setUserVerificationFlags({
      userId: user.user_id,
      emailVerified,
      phoneVerified
    });

    const resolvedSellerId = updatedUser.seller_id || updatedUser.user_id;
    const shop = await this.identityRepository.findShopByUserId(updatedUser.user_id, resolvedSellerId);
    
    if (shop) {
      dispatchSyncEvent('ShopUpdated', shop.shop_id);
    }

    const token = this.tokenService.signAccessToken({
      user_id: updatedUser.user_id,
      seller_id: updatedUser.seller_id || shop.seller_id || resolvedSellerId,
      shop_id: shop.shop_id
    });
    const sessionExpiresAt = this.tokenService.getAccessTokenExpiresAt(token);

    return {
      message: 'OTP verified successfully',
      token,
      sessionExpiresAt,
      seller: this.mappers.mapSellerPayload({ user: updatedUser, shop })
    };
  }

  async resendOtp(payload) {
    const { email, phone, purpose } = payload;

    if (!email && !phone) {
      throw new AppError(400, 'email or phone is required');
    }

    if (email) {
      const issued = await this.otpService.issueOtp({
        identifier: email,
        purpose: purpose === 'profile_email_change' ? 'profile_email_change' : 'registration_email'
      });

      return { message: 'OTP resent to email', otp: issued };
    }

    const issued = await this.otpService.issueOtp({
      identifier: phone,
      purpose: purpose === 'profile_phone_change' ? 'profile_phone_change' : 'registration_phone'
    });

    return { message: 'OTP resent to phone', otp: issued };
  }

  async requestContactChangeOtp(payload) {
    const { userId, type, newValue } = payload;

    const user = await this.identityRepository.findUserByUserId(userId);
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    if (type === 'email') {
      const existing = await this.identityRepository.findUserByEmail(newValue);
      if (existing && existing.user_id !== userId) {
        throw new AppError(409, 'Email already in use');
      }
    }

    if (type === 'phone') {
      const existing = await this.identityRepository.findUserByPhone(newValue);
      if (existing && existing.user_id !== userId) {
        throw new AppError(409, 'Phone already in use');
      }
    }

    const purpose = type === 'email' ? 'profile_email_change' : 'profile_phone_change';
    const otp = await this.otpService.issueOtp({ identifier: newValue, purpose, metadata: { userId } });

    return { message: `${type} OTP sent`, otp };
  }

  async verifyContactChangeOtp(payload) {
    const { userId, type, newValue, otp } = payload;

    const purpose = type === 'email' ? 'profile_email_change' : 'profile_phone_change';
    const verified = await this.otpService.verifyOtpCode({ identifier: newValue, purpose, otp });
    if (!verified.valid) {
      throw new AppError(400, verified.reason);
    }

    let updatedUser;
    if (type === 'email') {
      updatedUser = await this.identityRepository.updateUserEmail(userId, newValue);
    } else {
      updatedUser = await this.identityRepository.updateUserPhone(userId, newValue);
    }

    const resolvedSellerId = updatedUser?.seller_id || userId;
    const shop = await this.identityRepository.findShopByUserId(userId, resolvedSellerId);

    return {
      message: `${type} updated successfully via OTP`,
      seller: this.mappers.mapSellerPayload({ user: updatedUser, shop })
    };
  }

  async changePassword(payload) {
    const { userId, previousPassword, newPassword } = payload;

    const user = await this.identityRepository.findUserByUserId(userId);
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    const isValid = await bcrypt.compare(previousPassword, user.password_hash);
    if (!isValid) {
      throw new AppError(400, 'Previous password is incorrect');
    }

    const isSameAsOld = await bcrypt.compare(newPassword, user.password_hash);
    if (isSameAsOld) {
      throw new AppError(400, 'New password must be different from previous password');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await this.identityRepository.updateUserPasswordHash(userId, passwordHash);

    return {
      message: 'Password changed successfully'
    };
  }

  async requestForgotPasswordOtp(payload) {
    const { email } = payload;
    const user = await this.identityRepository.findUserByEmail(email);

    if (!user) {
      throw new AppError(404, 'No account found with this email');
    }

    const otp = await this.otpService.issueOtp({
      identifier: email,
      purpose: 'forgot_password_email',
      metadata: { userId: user.user_id }
    });

    return {
      message: 'OTP sent to email',
      otp
    };
  }

  async resetForgotPassword(payload) {
    const { email, otp, newPassword } = payload;

    const user = await this.identityRepository.findUserByEmail(email);
    if (!user) {
      throw new AppError(404, 'No account found with this email');
    }

    const check = await this.otpService.verifyOtpCode({
      identifier: email,
      purpose: 'forgot_password_email',
      otp
    });

    if (!check.valid) {
      throw new AppError(400, check.reason);
    }

    const isSameAsOld = await bcrypt.compare(newPassword, user.password_hash);
    if (isSameAsOld) {
      throw new AppError(400, 'New password must be different from current password');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await this.identityRepository.updateUserPasswordHash(user.user_id, passwordHash);

    return {
      message: 'Password reset successfully'
    };
  }
}
