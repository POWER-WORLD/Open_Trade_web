import type { BuyerUser } from '@prisma/client';

import { prisma } from '../../config/db';

type CreateBuyerUserInput = {
  userId: string;
  buyerId: string;
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
};

type UpdateBuyerProfileInput = {
  fullName: string;
  email: string;
  phone: string;
};

export const authRepository = {
  async findByEmail(email: string): Promise<BuyerUser | null> {
    return prisma.buyerUser.findFirst({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
      },
    });
  },

  async findByPhone(phone: string): Promise<BuyerUser | null> {
    return prisma.buyerUser.findUnique({
      where: {
        phone,
      },
    });
  },

  async findByIdentifier(identifier: string): Promise<BuyerUser | null> {
    const normalized = identifier.trim();

    if (normalized.includes('@')) {
      return this.findByEmail(normalized);
    }

    return this.findByPhone(normalized);
  },

  async findByEmailOrPhone(email: string, phone: string): Promise<BuyerUser | null> {
    return prisma.buyerUser.findFirst({
      where: {
        OR: [
          {
            email: {
              equals: email,
              mode: 'insensitive',
            },
          },
          {
            phone,
          },
        ],
      },
    });
  },

  async findByEmailOrPhoneExcludingUserId(
    email: string,
    phone: string,
    userId: string,
  ): Promise<BuyerUser | null> {
    return prisma.buyerUser.findFirst({
      where: {
        userId: {
          not: userId,
        },
        OR: [
          {
            email: {
              equals: email,
              mode: 'insensitive',
            },
          },
          {
            phone,
          },
        ],
      },
    });
  },

  async findByUserId(userId: string): Promise<BuyerUser | null> {
    return prisma.buyerUser.findUnique({
      where: {
        userId,
      },
    });
  },

  async findByBuyerId(buyerId: string): Promise<BuyerUser | null> {
    return prisma.buyerUser.findUnique({
      where: {
        buyerId,
      },
    });
  },

  async existsByUserIdOrBuyerId(userId: string, buyerId: string): Promise<boolean> {
    const count = await prisma.buyerUser.count({
      where: {
        OR: [{ userId }, { buyerId }],
      },
    });

    return count > 0;
  },

  async createBuyerUser(input: CreateBuyerUserInput): Promise<BuyerUser> {
    return prisma.buyerUser.create({
      data: {
        userId: input.userId,
        buyerId: input.buyerId,
        buyer_full_name: input.fullName,
        fullName: input.fullName,
        buyer_email: input.email.toLowerCase(),
        email: input.email.toLowerCase(),
        buyer_phone_number: input.phone,
        phone: input.phone,
        buyer_password_hash: input.passwordHash,
        password: input.passwordHash,
        emailVerified: false,
        phoneVerified: false,
      },
    });
  },

  async updateBuyerProfile(userId: string, input: UpdateBuyerProfileInput): Promise<BuyerUser> {
    return prisma.buyerUser.update({
      where: {
        userId,
      },
      data: {
        buyer_full_name: input.fullName,
        fullName: input.fullName,
        buyer_email: input.email.toLowerCase(),
        email: input.email.toLowerCase(),
        buyer_phone_number: input.phone,
        phone: input.phone,
      },
    });
  },

  async updateBuyerProfileByBuyerId(
    buyerId: string,
    input: UpdateBuyerProfileInput,
  ): Promise<BuyerUser> {
    return prisma.buyerUser.update({
      where: {
        buyerId,
      },
      data: {
        buyer_full_name: input.fullName,
        fullName: input.fullName,
        buyer_email: input.email.toLowerCase(),
        email: input.email.toLowerCase(),
        buyer_phone_number: input.phone,
        phone: input.phone,
      },
    });
  },

  async updateBuyerPassword(userId: string, passwordHash: string): Promise<BuyerUser> {
    return prisma.buyerUser.update({
      where: {
        userId,
      },
      data: {
        buyer_password_hash: passwordHash,
        password: passwordHash,
      },
    });
  },

  async updateBuyerPasswordByBuyerId(buyerId: string, passwordHash: string): Promise<BuyerUser> {
    return prisma.buyerUser.update({
      where: {
        buyerId,
      },
      data: {
        buyer_password_hash: passwordHash,
        password: passwordHash,
      },
    });
  },
};
