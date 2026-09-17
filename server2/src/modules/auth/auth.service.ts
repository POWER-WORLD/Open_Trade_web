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
  user_id: string;
  buyer_id: string;
  buyer_full_name: string;
  buyer_email: string;
  buyer_phone_number: string;
  buyer_profile_image?: string | null;
  full_name: string;
  email: string;
  phone: string;
  email_verified: boolean;
  phone_verified: boolean;
  created_at: Date;
  updated_at: Date;
};

function toPublicUser(user: BuyerUser): PublicBuyerUser {
  const fullName = user.buyer_full_name || user.fullName;
  const email = user.buyer_email || user.email;
  const phone = user.buyer_phone_number || user.phone;

  return {
    user_id: user.userId,
    buyer_id: user.buyerId,
    buyer_full_name: fullName,
    buyer_email: email,
    buyer_phone_number: phone,
    buyer_profile_image: user.buyer_profile_image || null,
    full_name: fullName,
    email,
    phone,
    email_verified: user.emailVerified,
    phone_verified: user.phoneVerified,
    created_at: user.createdAt,
    updated_at: user.updatedAt,
  };
}

export const authService = {
  async signup(payload: SignupInput): Promise<PublicBuyerUser> {
    if (payload.email_otp) {
      await otpService.verifyOTP(payload.email, 'signup', payload.email_otp);
    } else {
      const isVerified = await otpService.isEmailVerified(payload.email, 'signup');
      if (!isVerified) {
        throw new AppError(400, 'Email verification required.');
      }
    }

    const existingUser = await authRepository.findByEmailOrPhone(payload.email, payload.phone);

    if (existingUser) {
      const duplicateField =
        existingUser.email.toLowerCase() === payload.email.toLowerCase() ? 'email' : 'phone';
      throw new AppError(409, `A user with this ${duplicateField} already exists.`);
    }

    const passwordHash = await hashPassword(payload.password);

    const ids = await generateUniqueBuyerIdentifiers((userId, buyerId) =>
      authRepository.existsByUserIdOrBuyerId(userId, buyerId),
    );

    const user = await authRepository.createBuyerUser({
      userId: ids.userId,
      buyerId: ids.buyerId,
      fullName: payload.full_name,
      email: payload.email,
      phone: payload.phone,
      passwordHash,
    });

    const verifiedUser = await prisma.buyerUser.update({
      where: {
        userId: user.userId,
      },
      data: {
        emailVerified: true,
      },
    });

    // Clean up verified OTP to prevent replay attacks
    await otpService.consumeVerifiedOtp(payload.email, 'signup');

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

    if (payload.email) {
      user = await authRepository.findByEmail(payload.email);
    } else if (payload.phone) {
      user = await authRepository.findByPhone(payload.phone);
    } else if (payload.identifier) {
      user = await authRepository.findByIdentifier(payload.identifier);
    }

    if (!user) {
      throw new AppError(401, 'Invalid credentials.');
    }

    const passwordMatches = await comparePassword(payload.password, user.password);

    if (!passwordMatches) {
      throw new AppError(401, 'Invalid credentials.');
    }

    const token = signAccessToken({
      sub: user.userId,
      userId: user.userId,
      buyerId: user.buyerId,
    });

    const refreshToken = signRefreshToken({
      sub: user.userId,
      userId: user.userId,
      buyerId: user.buyerId,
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

    const user = await authRepository.findByUserId(decoded.userId);

    if (!user) {
      throw new AppError(401, 'Invalid refresh token.');
    }

    const token = signAccessToken({
      sub: user.userId,
      userId: user.userId,
      buyerId: user.buyerId,
    });

    const refreshToken = signRefreshToken({
      sub: user.userId,
      userId: user.userId,
      buyerId: user.buyerId,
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
