import bcrypt from 'bcryptjs';
import { AppError } from '../../../shared/base/AppError.js';
import { dispatchSyncEvent } from '../../../shared/utils/eventDispatcher.js';
import { env } from '../../../config/env.js';
import {
  normalizeRequiredCategories,
  normalizeSubcategories,
  normalizeTaxonomyValues
} from '../../../shared/utils/taxonomyHelper.js';

const formatSellerResponse = (user, shop) => {
  if (!user) return null;
  const seller_id = user.seller_id || user.user_id;
  const seller_full_name = user.seller_full_name || user.full_name || '';
  const seller_email = user.seller_email || user.email || '';
  const seller_phone_number = user.seller_phone_number || user.phone || null;
  const seller_profile_image = user.seller_profile_image || user.profile_photo_url || null;
  const shop_name = shop?.shop_name || '';
  const shop_status = shop?.shop_status || 'active';
  const rawType = String(shop?.shop_type || 'goods').trim().toLowerCase();
  const resolvedType = ['services', 'service', 'service_seller', 'service_provider'].includes(rawType)
    ? 'services'
    : ['hybrid', 'hybrid_seller'].includes(rawType)
      ? 'hybrid_seller'
      : 'goods';

  const isEmailVerified = Boolean(user.email_verified);
  const isPhoneVerified = Boolean(user.phone_verified);
  const verificationStatus = user.seller_verification_status || (isEmailVerified ? 'verified' : 'unverified');
  const accountStatus = user.seller_account_status || shop_status || 'active';

  const slugify = (text) =>
    String(text || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'shop';
  const resolvedShopSlug = shop?.shop_slug || (shop?.shop_name && shop?.shop_id ? `${slugify(shop.shop_name)}-${String(shop.shop_id).slice(-6)}` : null);

  return {
    user_id: user.user_id,
    seller_id,
    shop_id: shop?.shop_id || null,
    shop_slug: resolvedShopSlug,
    seller_full_name,
    seller_email,
    seller_phone_number,
    seller_profile_image,
    shop_name,
    shop_type: resolvedType,
    shop_status,
    seller_account_status: accountStatus,
    seller_verification_status: verificationStatus,
    email_verified: isEmailVerified,
    phone_verified: isPhoneVerified,
    seller_date_of_birth: user.date_of_birth
      ? user.date_of_birth instanceof Date
        ? user.date_of_birth.toISOString().slice(0, 10)
        : String(user.date_of_birth).slice(0, 10)
      : null,
    seller_gender: user.gender || null,
    seller_nationality: user.nationality || null,
    date_of_birth: user.date_of_birth || null,
    categories: normalizeRequiredCategories(shop?.categories),
    subcategories: normalizeSubcategories(shop?.subcategories)
  };
};

export class AuthService {
  constructor({
    identityRepository,
    otpService,
    pendingRegistrationService,
    tokenService,
    emailService,
    idGenerator,
    sellerCategoriesSet,
    sellerSubcategoriesSet,
    syncDispatcher = dispatchSyncEvent
  }) {
    this.identityRepository = identityRepository;
    this.otpService = otpService;
    this.pendingRegistrationService = pendingRegistrationService;
    this.tokenService = tokenService;
    this.emailService = emailService;
    this.idGenerator = idGenerator;
    this.sellerCategoriesSet = sellerCategoriesSet;
    this.sellerSubcategoriesSet = sellerSubcategoriesSet;
    this.dispatchSyncEvent = syncDispatcher;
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
    const normalizedEmail = String(seller_email || '').trim().toLowerCase();
    const normalizedPhone = typeof seller_phone_number === 'string' && seller_phone_number.trim()
      ? seller_phone_number.trim()
      : null;

    const rawCategories = normalizeTaxonomyValues(categories);
    const rawSubcategories = normalizeTaxonomyValues(subcategories);

    if (rawCategories.length === 0) {
      throw new AppError(400, 'At least one entry in categories is required');
    }

    const resolvedShopName = String(shop_name || '').trim();
    const rawShopType = String(shop_type || 'goods').trim().toLowerCase();
    const resolvedShopType = ['services', 'service', 'service_seller', 'service_provider'].includes(rawShopType)
      ? 'services'
      : ['hybrid', 'hybrid_seller'].includes(rawShopType)
        ? 'hybrid_seller'
        : 'goods';

    const [existingByEmail, existingByPhone] = await Promise.all([
      this.identityRepository.findUserByEmail(normalizedEmail),
      normalizedPhone ? this.identityRepository.findUserByPhone(normalizedPhone) : Promise.resolve(null)
    ]);

    if (existingByEmail) {
      throw new AppError(409, 'Email already registered');
    }

    if (existingByPhone) {
      throw new AppError(409, 'Phone already registered');
    }

    const passwordHash = await bcrypt.hash(seller_password, 12);

    const pendingResult = await this.pendingRegistrationService.createPendingRegistration({
      seller_full_name: String(seller_full_name || '').trim(),
      seller_email: normalizedEmail,
      seller_phone_number: normalizedPhone,
      seller_password_hash: passwordHash,
      shop_name: resolvedShopName,
      shop_type: resolvedShopType,
      categories: rawCategories,
      subcategories: rawSubcategories
    });

    // Send the email OTP via Nodemailer with fail-safe logging
    try {
      await this.emailService.sendVerificationEmail(
        normalizedEmail,
        pendingResult.emailOtp.code,
        'registration_email'
      );
    } catch (mailError) {
      console.warn('[AuthService] Could not send verification email via SMTP:', mailError.message);
      console.info(`[Dev OTP Helper] Verification OTP for ${normalizedEmail}: ${pendingResult.emailOtp.code}`);
    }

    const isDev = env.nodeEnv !== 'production';

    return {
      statusCode: 200,
      body: {
        message: 'Verification OTP sent to your email. Please verify to complete registration.',
        pending: true,
        pendingToken: pendingResult.pendingToken,
        email: normalizedEmail,
        otp: {
          email: {
            expiresInMinutes: pendingResult.emailOtp.expiresInMinutes
          }
        },
        ...(isDev ? { dev_otp: { email: pendingResult.emailOtp.code } } : {})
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
    const shop = await this.identityRepository.findShopByUserId(user.user_id, resolvedSellerId, {
      skipSellerIdResolution: true
    });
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
    const { email, phone, otp, emailOtp, phoneOtp, pendingToken } = payload;

    const verification = await this.pendingRegistrationService.verifyPendingRegistrationOtp({
      email,
      phone,
      otp,
      emailOtp,
      phoneOtp,
      pendingToken
    });

    if (!verification.found) {
      let existingUser = null;
      if (email) {
        existingUser = await this.identityRepository.findUserByEmail(email);
      } else if (phone) {
        existingUser = await this.identityRepository.findUserByPhone(phone);
      }

      if (existingUser?.email_verified) {
        throw new AppError(409, 'Account is already verified. Please log in.');
      }

      throw new AppError(
        404,
        'No pending registration found or verification code expired. Please register again.'
      );
    }

    try {
      let persistedUser = null;
      let persistedShop = null;

      if (verification.kind === 'legacy_verification') {
        const existingUser = await this.identityRepository.findUserByEmail(
          verification.registrationData.seller_email
        );
        if (!existingUser) {
          throw new AppError(404, 'User not found for provided email/phone');
        }

        persistedUser = await this.identityRepository.setUserVerificationFlags({
          userId: existingUser.user_id,
          emailVerified: verification.emailVerified || existingUser.email_verified,
          phoneVerified: verification.phoneVerified || existingUser.phone_verified
        });

        if (!persistedUser || !persistedUser.email_verified) {
          throw new AppError(403, 'Email must be verified to complete registration');
        }

        const resolvedSellerId = persistedUser.seller_id || persistedUser.user_id;
        persistedShop = await this.identityRepository.findShopByUserId(
          persistedUser.user_id,
          resolvedSellerId,
          { skipSellerIdResolution: true }
        );
        await verification.consume();
      } else {
        if (!verification.emailVerified) {
          throw new AppError(403, 'Email must be verified to complete registration');
        }

        const regData = verification.registrationData;
        const user_id = this.idGenerator.createUserId();
        const seller_id = this.idGenerator.createSellerId();
        const shop_id = this.idGenerator.createShopId();

        try {
          const created = await this.identityRepository.createVerifiedSellerAccountAndShop({
            user_id,
            seller_id,
            shop_id,
            seller_full_name: regData.seller_full_name,
            seller_email: regData.seller_email,
            seller_phone_number: regData.seller_phone_number,
            seller_password_hash: regData.seller_password_hash,
            email_verified: true,
            phone_verified: regData.seller_phone_number ? Boolean(verification.phoneVerified) : true,
            shop_name: regData.shop_name,
            shop_type: regData.shop_type,
            categories: regData.categories,
            subcategories: regData.subcategories
          });
          persistedUser = created.user;
          persistedShop = created.shop;
        } catch (persistError) {
          if (persistError instanceof AppError && persistError.statusCode === 409) {
            await verification.consume();
          }
          throw persistError;
        }

        await verification.consume();
      }

      if (persistedShop?.shop_id) {
        this.dispatchSyncEvent('ShopUpdated', persistedShop.shop_id);
      }

      const resolvedSellerId = persistedUser.seller_id || persistedUser.user_id;
      const token = this.tokenService.signAccessToken({
        user_id: persistedUser.user_id,
        seller_id: persistedUser.seller_id || persistedShop?.seller_id || resolvedSellerId,
        shop_id: persistedShop?.shop_id || null
      });
      const sessionExpiresAt = this.tokenService.getAccessTokenExpiresAt(token);

      return {
        message: 'OTP verified successfully',
        token,
        sessionExpiresAt,
        seller: formatSellerResponse(persistedUser, persistedShop)
      };
    } finally {
      await verification.releaseLock();
    }
  }

  async resendOtp(payload) {
    const { email, phone, pendingToken, purpose } = payload;

    if (!email && !phone && !pendingToken) {
      throw new AppError(400, 'email, phone, or pendingToken is required');
    }

    if (purpose === 'profile_email_change' || purpose === 'profile_phone_change') {
      const identifier = purpose === 'profile_email_change' ? email : phone;
      if (!identifier) {
        throw new AppError(400, `${purpose === 'profile_email_change' ? 'email' : 'phone'} is required`);
      }

      const issued = await this.otpService.issueOtp({ identifier, purpose });

      if (purpose === 'profile_email_change') {
        try {
          await this.emailService.sendVerificationEmail(identifier, issued.code, purpose);
        } catch (mailError) {
          console.warn('[AuthService] Could not resend email OTP via SMTP:', mailError.message);
          console.info(`[Dev OTP Helper] Resent OTP for ${identifier}: ${issued.code}`);
        }
      }

      const { code, ...rest } = issued;
      const isDev = env.nodeEnv !== 'production';
      return {
        message: purpose === 'profile_email_change' ? 'OTP resent to email' : 'OTP resent to phone',
        otp: rest,
        ...(isDev && purpose === 'profile_email_change' ? { dev_otp: { email: code } } : {})
      };
    }

    let resent = await this.pendingRegistrationService.resendPendingRegistrationOtp({
      email,
      phone,
      pendingToken
    });

    if (!resent) {
      let existingUser = null;
      if (email) {
        existingUser = await this.identityRepository.findUserByEmail(email);
      } else if (phone) {
        existingUser = await this.identityRepository.findUserByPhone(phone);
      }

      if (!existingUser) {
        throw new AppError(
          404,
          'No pending registration found or registration expired. Please register again.'
        );
      }

      if (existingUser.email_verified) {
        throw new AppError(409, 'Account is already verified. Please log in.');
      }

      resent = await this.pendingRegistrationService.createPendingRegistration(
        {
          seller_email: existingUser.email || existingUser.seller_email,
          seller_phone_number: existingUser.phone || existingUser.seller_phone_number
        },
        { kind: 'legacy_verification' }
      );
    }

    try {
      await this.emailService.sendVerificationEmail(
        resent.email,
        resent.emailOtp.code,
        'registration_email'
      );
    } catch (mailError) {
      console.warn('[AuthService] Could not resend email OTP via SMTP:', mailError.message);
      console.info(`[Dev OTP Helper] Resent OTP for ${resent.email}: ${resent.emailOtp.code}`);
    }

    const isDev = env.nodeEnv !== 'production';
    return {
      message: 'OTP resent to email',
      pending: true,
      pendingToken: resent.pendingToken,
      email: resent.email,
      otp: {
        expiresInMinutes: resent.emailOtp.expiresInMinutes
      },
      ...(isDev ? { dev_otp: { email: resent.emailOtp.code } } : {})
    };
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
    const shop = await this.identityRepository.findShopByUserId(userId, resolvedSellerId, {
      skipSellerIdResolution: true
    });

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
