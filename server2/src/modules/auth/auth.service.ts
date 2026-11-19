import type { BuyerUser } from '@prisma/client';

import { env } from '../../config/env';
import { AppError } from '../../utils/appError';
import { comparePassword, hashPassword } from '../../utils/hash';
import { generateUniqueBuyerIdentifiers } from '../../utils/idGenerator';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/token';
import type { LoginInput, RefreshTokenInput, SignupInput } from './auth.schema';
import { authRepository } from './auth.repository';
import { otpService } from '../../services/email/otp.service';
import { prisma } from '../../config/db';

type PublicBuyerUser = {
  buyer_id: string;
  user_id: string;
  buyer_full_name: string;
  buyer_email: string;
  buyer_phone_number: string;
  buyer_profile_image: string | null;
  buyer_email_verified: boolean;
  buyer_phone_verified: boolean;
  buyer_account_status: string;
  buyer_created_at: Date;
  buyer_updated_at: Date;
};

export function toPublicUser(user: BuyerUser): PublicBuyerUser {
  return {
    buyer_id: user.buyer_id,
    user_id: user.user_id,
    buyer_full_name: user.buyer_full_name,
    buyer_email: user.buyer_email,
    buyer_phone_number: user.buyer_phone_number,
    buyer_profile_image: user.buyer_profile_image ?? null,
    buyer_email_verified: user.buyer_email_verified,
    buyer_phone_verified: user.buyer_phone_verified,
    buyer_account_status: user.buyer_account_status,
    buyer_created_at: user.buyer_created_at,
    buyer_updated_at: user.buyer_updated_at,
  };
}

export const authService = {
  async signup(payload: SignupInput): Promise<PublicBuyerUser> {
    if (payload.buyer_email_otp) {
      await otpService.verifyOTP(payload.buyer_email, 'signup', payload.buyer_email_otp);
    } else {
      const isVerified = await otpService.isEmailVerified(payload.buyer_email, 'signup');
      if (!isVerified) {
        throw new AppError(400, 'Email verification required.');
      }
    }

    const existingUser = await authRepository.findByEmailOrPhone(payload.buyer_email, payload.buyer_phone_number);

    if (existingUser) {
      const duplicateField =
        existingUser.buyer_email.toLowerCase() === payload.buyer_email.toLowerCase() ? 'email' : 'phone';
      throw new AppError(409, `A user with this ${duplicateField} already exists.`);
    }

    const buyer_password_hash = await hashPassword(payload.password);

    const ids = await generateUniqueBuyerIdentifiers((user_id, buyer_id) =>
      authRepository.existsByUserIdOrBuyerId(user_id, buyer_id),
    );

    const user = await authRepository.createBuyerUser({
      buyer_id: ids.buyer_id,
      user_id: ids.user_id,
      buyer_full_name: payload.buyer_full_name,
      buyer_email: payload.buyer_email,
      buyer_phone_number: payload.buyer_phone_number,
      buyer_password_hash,
    });

    const verifiedUser = await prisma.buyerUser.update({
      where: {
        buyer_id: user.buyer_id,
      },
      data: {
        buyer_email_verified: true,
      },
    });

    // Clean up verified OTP to prevent replay attacks
    await otpService.consumeVerifiedOtp(payload.buyer_email, 'signup');

    return toPublicUser(verifiedUser);
  },

  async login(payload: LoginInput): Promise<{
    token: string;
    refresh_token: string;
    token_type: 'Bearer';
    expires_in: string;
    user: PublicBuyerUser;
  }> {
    let user: BuyerUser | null = null;

    if (payload.buyer_email) {
      user = await authRepository.findByEmail(payload.buyer_email);
    } else if (payload.buyer_phone_number) {
      user = await authRepository.findByPhone(payload.buyer_phone_number);
    } else if (payload.identifier) {
      user = await authRepository.findByIdentifier(payload.identifier);
    }

    if (!user) {
      throw new AppError(401, 'Invalid credentials.');
    }

    const accountStatus = String(user.buyer_account_status || 'active').toLowerCase();
    if (['inactive', 'deactivated', 'suspended', 'banned', 'blocked'].includes(accountStatus)) {
      throw new AppError(403, `Your buyer account is currently ${user.buyer_account_status}. Access is restricted. Please contact customer support.`);
    }

    const passwordMatches = await comparePassword(payload.password, user.buyer_password_hash);

    if (!passwordMatches) {
      throw new AppError(401, 'Invalid credentials.');
    }

    const token = signAccessToken({
      sub: user.buyer_id,
      buyer_id: user.buyer_id,
      user_id: user.user_id,
    });

    const refreshToken = signRefreshToken({
      sub: user.buyer_id,
      buyer_id: user.buyer_id,
      user_id: user.user_id,
    });

    return {
      token,
      refresh_token: refreshToken,
      token_type: 'Bearer',
      expires_in: env.jwtExpiresIn,
      user: toPublicUser(user),
    };
  },

  async refreshToken(payload: RefreshTokenInput): Promise<{
    token: string;
    refresh_token: string;
    token_type: 'Bearer';
    expires_in: string;
    user: PublicBuyerUser;
  }> {
    const decoded = verifyRefreshToken(payload.refresh_token);

    if (decoded.type !== 'refresh') {
      throw new AppError(401, 'Invalid refresh token.');
    }

    const user = await authRepository.findByBuyerId(decoded.buyer_id);

    if (!user) {
      throw new AppError(401, 'Invalid refresh token.');
    }

    const token = signAccessToken({
      sub: user.buyer_id,
      buyer_id: user.buyer_id,
      user_id: user.user_id,
    });

    const refreshToken = signRefreshToken({
      sub: user.buyer_id,
      buyer_id: user.buyer_id,
      user_id: user.user_id,
    });

    return {
      token,
      refresh_token: refreshToken,
      token_type: 'Bearer',
      expires_in: env.jwtExpiresIn,
      user: toPublicUser(user),
    };
  },
};
