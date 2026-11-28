import type { BuyerUser } from '@prisma/client';

import { prisma } from '../../config/db';

type CreateBuyerUserInput = {
  buyer_id: string;
  user_id: string;
  buyer_full_name: string;
  buyer_email: string;
  buyer_phone_number: string;
  buyer_password_hash: string;
  buyer_email_verified?: boolean;
};

type UpdateBuyerProfileInput = {
  buyer_full_name: string;
  buyer_email: string;
  buyer_phone_number: string;
};

export const authRepository = {
  async findByEmail(buyer_email: string): Promise<BuyerUser | null> {
    const normalizedEmail = buyer_email.trim().toLowerCase();
    const exactMatch = await prisma.buyerUser.findUnique({
      where: {
        buyer_email: normalizedEmail,
      },
    });
    if (exactMatch) {
      return exactMatch;
    }

    return prisma.buyerUser.findFirst({
      where: {
        buyer_email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
    });
  },

  async findByPhone(buyer_phone_number: string): Promise<BuyerUser | null> {
    return prisma.buyerUser.findUnique({
      where: {
        buyer_phone_number,
      },
    });
  },

  async findByIdentifier(identifier: string): Promise<BuyerUser | null> {
    const trimmed_identifier = identifier.trim();

    if (trimmed_identifier.includes('@')) {
      return this.findByEmail(trimmed_identifier);
    }

    return this.findByPhone(trimmed_identifier);
  },

  async findByEmailOrPhone(buyer_email: string, buyer_phone_number: string): Promise<BuyerUser | null> {
    const normalizedEmail = buyer_email.trim().toLowerCase();
    return prisma.buyerUser.findFirst({
      where: {
        OR: [
          {
            buyer_email: normalizedEmail,
          },
          {
            buyer_phone_number,
          },
        ],
      },
    });
  },

  async findByEmailOrPhoneExcludingBuyerId(
    buyer_email: string,
    buyer_phone_number: string,
    buyer_id: string,
  ): Promise<BuyerUser | null> {
    const normalizedEmail = buyer_email.trim().toLowerCase();
    return prisma.buyerUser.findFirst({
      where: {
        buyer_id: {
          not: buyer_id,
        },
        OR: [
          {
            buyer_email: normalizedEmail,
          },
          {
            buyer_phone_number,
          },
        ],
      },
    });
  },

  async findByUserId(user_id: string): Promise<BuyerUser | null> {
    return prisma.buyerUser.findUnique({
      where: {
        user_id,
      },
    });
  },

  async findByBuyerId(buyer_id: string): Promise<BuyerUser | null> {
    return prisma.buyerUser.findUnique({
      where: {
        buyer_id,
      },
    });
  },

  async existsByUserIdOrBuyerId(user_id: string, buyer_id: string): Promise<boolean> {
    const count = await prisma.buyerUser.count({
      where: {
        OR: [{ user_id }, { buyer_id }],
      },
    });

    return count > 0;
  },

  async createBuyerUser(input: CreateBuyerUserInput): Promise<BuyerUser> {
    return prisma.buyerUser.create({
      data: {
        buyer_id: input.buyer_id,
        user_id: input.user_id,
        buyer_full_name: input.buyer_full_name,
        buyer_email: input.buyer_email.toLowerCase(),
        buyer_phone_number: input.buyer_phone_number,
        buyer_password_hash: input.buyer_password_hash,
        buyer_email_verified: input.buyer_email_verified ?? false,
        buyer_phone_verified: false,
      },
    });
  },

  async updateBuyerProfile(buyer_id: string, input: UpdateBuyerProfileInput): Promise<BuyerUser> {
    return prisma.buyerUser.update({
      where: {
        buyer_id,
      },
      data: {
        buyer_full_name: input.buyer_full_name,
        buyer_email: input.buyer_email.toLowerCase(),
        buyer_phone_number: input.buyer_phone_number,
      },
    });
  },

  async updateBuyerPassword(buyer_id: string, buyer_password_hash: string): Promise<BuyerUser> {
    return prisma.buyerUser.update({
      where: {
        buyer_id,
      },
      data: {
        buyer_password_hash,
      },
    });
  },
};
