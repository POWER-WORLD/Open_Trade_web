import { rawEnv } from './env';

export const authConfig = {
  adminSecretKey: rawEnv.ADMIN_SECRET_KEY,
  jwt: {
    secret: rawEnv.JWT_SECRET || null,
    expiresIn: rawEnv.JWT_EXPIRES_IN,
    refreshSecret: rawEnv.JWT_REFRESH_SECRET || null,
    refreshExpiresIn: rawEnv.JWT_REFRESH_EXPIRES_IN,
  },
  cookies: {
    secret: rawEnv.COOKIE_SECRET || null,
  },
  internalServiceKeys: {
    seller: rawEnv.SELLER_INTERNAL_API_KEY,
    buyer: rawEnv.BUYER_INTERNAL_API_KEY,
    delivery: rawEnv.DELIVERY_INTERNAL_API_KEY,
    admin: rawEnv.ADMIN_INTERNAL_API_KEY,
  },
};

export type AuthConfig = typeof authConfig;
