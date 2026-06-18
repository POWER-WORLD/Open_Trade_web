import { rawEnv } from './env.js';

export const urlsConfig = {
  frontend: {
    seller: rawEnv.SELLER_FRONTEND_URL,
    buyer: rawEnv.BUYER_FRONTEND_URL,
    delivery: rawEnv.DELIVERY_FRONTEND_URL,
    admin: rawEnv.ADMIN_FRONTEND_URL,
  },
  backend: {
    seller: rawEnv.SELLER_BACKEND_URL,
    buyer: rawEnv.BUYER_BACKEND_URL,
    delivery: rawEnv.DELIVERY_BACKEND_URL,
    admin: rawEnv.ADMIN_BACKEND_URL,
  },
};

export type UrlsConfig = typeof urlsConfig;
