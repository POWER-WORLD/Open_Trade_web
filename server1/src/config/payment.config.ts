import { rawEnv } from './env.js';

export const paymentConfig = {
  stripe: {
    secretKey: rawEnv.STRIPE_SECRET_KEY || null,
    webhookSecret: rawEnv.STRIPE_WEBHOOK_SECRET || null,
  },
};

export type PaymentConfig = typeof paymentConfig;
