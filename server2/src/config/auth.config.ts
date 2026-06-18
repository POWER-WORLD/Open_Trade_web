import { rawEnv } from './env';

export const authConfig = {
  jwt: {
    secret: rawEnv.JWT_SECRET,
    expiresIn: rawEnv.JWT_EXPIRES_IN,
    refreshSecret: rawEnv.JWT_REFRESH_SECRET || rawEnv.JWT_SECRET,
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
  bcrypt: {
    saltRounds: rawEnv.BCRYPT_SALT_ROUNDS,
  },
};

export type AuthConfig = typeof authConfig;
