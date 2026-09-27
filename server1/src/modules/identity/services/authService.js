import bcrypt from 'bcryptjs';
import { AppError } from '../../../shared/base/AppError.js';
import { dispatchSyncEvent } from '../../../shared/utils/eventDispatcher.js';
import { env } from '../../../config/env.js';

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

const formatSellerResponse = (user, shop) => {
  if (!user) return null;
  const seller_id = user.seller_id || user.user_id;
  const seller_full_name = user.seller_full_name || user.full_name || '';
  const seller_email = user.seller_email || user.email || '';
  const seller_phone_number = user.seller_phone_number || user.phone || null;
  const seller_profile_image = user.seller_profile_image || user.profile_photo_url || null;
  const shop_name = shop?.shop_name || shop?.spaceName || shop?.space_name || '';
  const shop_status = shop?.shop_status || shop?.status || 'active';
  const rawType = String(shop?.shop_type || shop?.space_type || shop?.spaceType || 'goods').trim().toLowerCase();
  const resolvedType = ['services', 'service', 'service_seller', 'service_provider'].includes(rawType)
    ? 'services'
    : ['hybrid', 'hybrid_seller'].includes(rawType)
      ? 'hybrid_seller'
      : 'goods';

  const isEmailVerified = Boolean(user.email_verified);
  const isPhoneVerified = Boolean(user.phone_verified);
  const verificationStatus = user.seller_verification_status || (isEmailVerified ? 'verified' : 'unverified');
  const accountStatus = user.seller_account_status || shop_status || 'active';

  return {
    user_id: user.user_id,
    userId: user.user_id,
    seller_id,
    sellerId: seller_id,
    shop_id: shop?.shop_id || shop?.shopId || null,
    shopId: shop?.shop_id || shop?.shopId || null,
    seller_full_name,
    fullName: seller_full_name,
    seller_email,
    email: seller_email,
    seller_phone_number,
    phone: seller_phone_number,
    seller_profile_image,
    shop_name,
    shopName: shop_name,
    spaceName: shop_name,
    space_name: shop_name,
    shop_type: resolvedType,
    shopType: resolvedType,
    space_type: resolvedType,
    spaceType: resolvedType,
    shop_status,
    status: shop_status,
    seller_account_status: accountStatus,
    account_status: accountStatus,
    seller_verification_status: verificationStatus,
    verification_status: verificationStatus,
    email_verified: isEmailVerified,
    emailVerified: isEmailVerified,
    is_verified: isEmailVerified,
    isVerified: isEmailVerified,
    phone_verified: isPhoneVerified,
    phoneVerified: isPhoneVerified,
    date_of_birth: user.date_of_birth || null,
    categories: shop?.categories || [],
    subcategories: shop?.subcategories || []
  };
};

export class AuthService {
  constructor({
    identityRepository,
    otpService,
    tokenService,
    emailService,
    idGenerator,
    sellerCategorySet,
    sellerSubcategorySet
  }) {
    this.identityRepository = identityRepository;
    this.otpService = otpService;
    this.tokenService = tokenService;
    this.emailService = emailService;
    this.idGenerator = idGenerator;
    this.sellerCategorySet = sellerCategorySet;
    this.sellerSubcategorySet = sellerSubcategorySet;
  }

  async registerSeller(payload) {
    const {
      seller_full_name,
      seller_email,
      seller_phone_number,
      seller_password,
      shop_name,
      shop_type,
      categories = [],
      subcategories = []
    } = payload;
    const normalizedPhone = typeof seller_phone_number === 'string' && seller_phone_number.trim() ? seller_phone_number.trim() : null;

    const existingByEmail = await this.identityRepository.findUserByEmail(seller_email);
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
    const passwordHash = await bcrypt.hash(seller_password, 12);

    const createdUser = await this.identityRepository.createSellerUser({
      user_id: userId,
      seller_id: sellerId,
      seller_full_name,
      seller_email,
      seller_phone_number: normalizedPhone,
      seller_password_hash: passwordHash,
      email_verified: false,
      phone_verified: normalizedPhone ? false : true
    });

    const rawCategories = normalizeToArray(categories).map((item) => String(item).trim()).filter(Boolean);
    const rawSubcategories = normalizeToArray(subcategories).map((item) => String(item).trim()).filter(Boolean);

    if (rawCategories.length === 0) {
      throw new AppError(400, 'At least one category is required');
    }

    const categoriesForShop = Array.from(new Set(rawCategories));
    const subcategoriesForShop = Array.from(new Set(rawSubcategories));

    const resolvedShopName = shop_name || payload.spaceName || payload.space_name;
    const rawShopType = String(shop_type || payload.space_type || payload.spaceType || 'goods').trim().toLowerCase();
    const resolvedShopType = ['services', 'service', 'service_seller', 'service_provider'].includes(rawShopType)
      ? 'services'
      : ['hybrid', 'hybrid_seller'].includes(rawShopType)
        ? 'hybrid_seller'
        : 'goods';

    await this.identityRepository.createSellerShop({
      shop_id: shopId,
      user_id: userId,
      seller_id: sellerId,
      shop_name: resolvedShopName,
      spaceName: resolvedShopName,
      shop_type: resolvedShopType,
      space_type: resolvedShopType,
      spaceType: resolvedShopType,
      categories: categoriesForShop,
      subcategories: subcategoriesForShop,
      business_email: seller_email,
      business_phone: normalizedPhone
    });

    dispatchSyncEvent('ShopUpdated', shopId);

    const emailOtpResult = await this.otpService.issueOtp({
      identifier: seller_email,
      purpose: 'registration_email',
      metadata: { userId }
    });

    // Send the email OTP via Nodemailer with fail-safe logging
    try {
      await this.emailService.sendVerificationEmail(seller_email, emailOtpResult.code, 'registration_email');
    } catch (mailError) {
      console.warn('[AuthService] Could not send verification email via SMTP:', mailError.message);
      console.info(`[Dev OTP Helper] Verification OTP for ${seller_email}: ${emailOtpResult.code}`);
    }

    const phoneOtpResult = normalizedPhone
      ? await this.otpService.issueOtp({
          identifier: normalizedPhone,
          purpose: 'registration_phone',
          metadata: { userId }
        })
      : null;

    // Filter out the raw 'code' property from the returned OTP info to keep the API secure
    const { code: emailCode, ...emailOtp } = emailOtpResult;
    const isDev = env.nodeEnv !== 'production';

    return {
      statusCode: 201,
      body: {
        message: 'Registration successful. Verify email with OTP.',
        ids: {
          user_id: createdUser.user_id,
          shop_id: shopId
        },
        otp: {
          email: emailOtp
        },
        ...(isDev ? { dev_otp: { email: emailOtpResult.code } } : {})
      }
    };
  }

  async loginSeller(payload) {
    const { emailOrPhone, password } = payload;

    const user = await this.identityRepository.findUserByEmailOrPhone(emailOrPhone);
    if (!user) {
      throw new AppError(401, 'Invalid credentials');
    }

    const accountStatus = String(user.seller_account_status || 'active').toLowerCase();
    if (['inactive', 'deactivated', 'suspended', 'banned', 'blocked'].includes(accountStatus)) {
      throw new AppError(403, `Your seller account is currently ${user.seller_account_status}. Access to the seller portal is restricted. Please contact marketplace administration.`);
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new AppError(401, 'Invalid credentials');
    }

    if (!user.email_verified) {
      throw new AppError(403, 'Account is not verified. Please verify your email with OTP.', {
        email: user.email || user.seller_email
      });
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
      seller: formatSellerResponse(user, shop)
    };
  }

  async verifyRegistrationOtp(payload) {
    const { email, phone, otp, emailOtp, phoneOtp } = payload;

    let user = null;
    if (email) {
      user = await this.identityRepository.findUserByEmail(email);
    } else if (phone) {
      user = await this.identityRepository.findUserByPhone(phone);
    }

    if (!user) {
      throw new AppError(404, 'User not found for provided email/phone');
    }

    let emailVerified = null;
    let phoneVerified = null;
    let verificationAttempted = false;

    // Verify Email OTP if provided
    const targetEmailOtp = emailOtp || (email && otp ? otp : null) || otp;
    if (targetEmailOtp) {
      verificationAttempted = true;
      const check = await this.otpService.verifyOtpCode({
        identifier: user.email,
        purpose: 'registration_email',
        otp: targetEmailOtp
      });
      if (!check.valid) {
        throw new AppError(400, `Email OTP ${check.reason}`);
      }
      emailVerified = true;
    }

    // Verify Phone OTP if provided
    const targetPhoneOtp = phoneOtp || (phone && otp && !email ? otp : null);
    if (targetPhoneOtp && user.phone) {
      verificationAttempted = true;
      const check = await this.otpService.verifyOtpCode({
        identifier: user.phone,
        purpose: 'registration_phone',
        otp: targetPhoneOtp
      });
      if (!check.valid) {
        throw new AppError(400, `Phone OTP ${check.reason}`);
      }
      phoneVerified = true;
    }

    if (!verificationAttempted) {
      throw new AppError(400, 'Verification code (email OTP) must be provided');
    }

    const updatedUser = await this.identityRepository.setUserVerificationFlags({
      userId: user.user_id,
      emailVerified: emailVerified ?? user.email_verified,
      phoneVerified: phoneVerified ?? user.phone_verified
    });

    if (!updatedUser || !updatedUser.email_verified) {
      throw new AppError(403, 'Email must be verified to complete registration');
    }

    const resolvedSellerId = updatedUser.seller_id || updatedUser.user_id;
    const shop = await this.identityRepository.findShopByUserId(updatedUser.user_id, resolvedSellerId);
    
    if (shop) {
      dispatchSyncEvent('ShopUpdated', shop.shopId || shop.shop_id);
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
      seller: formatSellerResponse(updatedUser, shop)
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

      // Send resent email OTP via Nodemailer with fail-safe logging
      try {
        await this.emailService.sendVerificationEmail(email, issued.code, purpose === 'profile_email_change' ? 'profile_email_change' : 'registration_email');
      } catch (mailError) {
        console.warn('[AuthService] Could not resend email OTP via SMTP:', mailError.message);
        console.info(`[Dev OTP Helper] Resent OTP for ${email}: ${issued.code}`);
      }

      const { code, ...rest } = issued;
      const isDev = env.nodeEnv !== 'production';
      return {
        message: 'OTP resent to email',
        otp: rest,
        ...(isDev ? { dev_otp: { email: issued.code } } : {})
      };
    }

    const issued = await this.otpService.issueOtp({
      identifier: phone,
      purpose: purpose === 'profile_phone_change' ? 'profile_phone_change' : 'registration_phone'
    });

    const { code, ...rest } = issued;
    return { message: 'OTP resent to phone', otp: rest };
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

    // Send change-contact email OTP via Nodemailer
    if (type === 'email') {
      await this.emailService.sendVerificationEmail(newValue, otp.code, 'profile_email_change');
    }

    const { code, ...rest } = otp;
    return { message: `${type} OTP sent`, otp: rest };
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
      seller: formatSellerResponse(updatedUser, shop)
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

    // Send forgot password email via Nodemailer with fail-safe logging
    try {
      await this.emailService.sendVerificationEmail(email, otp.code, 'forgot_password_email');
    } catch (mailError) {
      console.warn('[AuthService] Could not send forgot password email via SMTP:', mailError.message);
      console.info(`[Dev OTP Helper] Forgot password OTP for ${email}: ${otp.code}`);
    }

    const { code, ...rest } = otp;
    return {
      message: 'OTP sent to email',
      otp: rest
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
