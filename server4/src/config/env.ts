import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

// Default mapping for Prisma's database datasource url
// if (process.env.BUYER_NEON_DATABASE_URL) {
//   process.env.DATABASE_URL = process.env.BUYER_NEON_DATABASE_URL;
// } else if (process.env.DELIVERY_NEON_DATABASE_URL) {
//   process.env.DATABASE_URL = process.env.DELIVERY_NEON_DATABASE_URL;
// }

const envSchema = z.object({
  // Application
  APP_NAME: z.string().default('openedtrade Admin'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5004),
  BASE_URL: z.string().url().default('http://localhost:5004'),

  // MongoDB
  ADMIN_MONGO_DATABASE_URL: z.string().min(1, 'ADMIN_MONGO_DATABASE_URL is required'),
  ADMIN_MONGO_DATABASE_NAME: z.string().default('opentrade_admin_db'),
  ADMIN_MONGO_CLUSTER_NAME: z.string().optional(),

  // PostgreSQL
  ADMIN_NEON_DATABASE_URL: z.string().optional(),
  ADMIN_POSTGRES_DATABASE_NAME: z.string().default('opentrade_admin_db'),
  // DATABASE_URL: z.string().optional(), // set dynamically via map above

  // Authentication
  JWT_SECRET: z.string().optional(),
  JWT_REFRESH_SECRET: z.string().optional(),
  JWT_EXPIRES_IN: z.string().default('24h'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  // Cookies
  COOKIE_SECRET: z.string().optional(),

  // Email
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.string().optional(),

  // Redis
  REDIS_URL: z.string().optional(),

  // Storage
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_UPLOAD_PRESET: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  // Payments
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),

  // Frontend URLs
  SELLER_FRONTEND_URL: z.string().url().default('http://localhost:3001'),
  BUYER_FRONTEND_URL: z.string().url().default('http://localhost:3002'),
  DELIVERY_FRONTEND_URL: z.string().url().default('http://localhost:3003'),
  ADMIN_FRONTEND_URL: z.string().url().default('http://localhost:3004'),

  // Backend URLs
  SELLER_BACKEND_URL: z.string().url().default('http://localhost:5001'),
  BUYER_BACKEND_URL: z.string().url().default('http://localhost:5002'),
  DELIVERY_BACKEND_URL: z.string().url().default('http://localhost:5003'),
  ADMIN_BACKEND_URL: z.string().url().default('http://localhost:5004'),

  // Internal APIs
  INTERNAL_SERVICE_KEY: z.string().optional(),
  INTERNAL_SERVICE_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),
  SELLER_INTERNAL_API_KEY: z.string().default('openedtrade-internal-service-key-2026'),
  BUYER_INTERNAL_API_KEY: z.string().default('openedtrade-internal-service-key-2026'),
  DELIVERY_INTERNAL_API_KEY: z.string().default('openedtrade-internal-service-key-2026'),
  ADMIN_INTERNAL_API_KEY: z.string().default('openedtrade-internal-service-key-2026'),

  // Secondary/Foreign Databases (Optional - communication preferred via APIs)
  WORKFORCE_MONGO_DATABASE_URL: z.string().optional(),
  WORKFORCE_MONGO_DATABASE_NAME: z.string().default('opentrade_workforce_db'),
  SELLER_MONGO_DATABASE_URL: z.string().optional(),
  SELLER_MONGO_DATABASE_NAME: z.string().default('opentrade_seller_db'),

  BUYER_NEON_DATABASE_URL: z.string().optional(),
  DELIVERY_NEON_DATABASE_URL: z.string().optional(),
  SELLER_NEON_DATABASE_URL: z.string().optional(),

  ALLOWED_ORIGINS: z.string().default('http://localhost:3000,http://localhost:3004'),

  ADMIN_SECRET_KEY: z.string().min(1, 'ADMIN_SECRET_KEY is required'),
});

const parsed = envSchema.safeParse(process.env);

export const envValidation = {
  isValid: parsed.success,
  issues: parsed.success ? [] : parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
};

if (!parsed.success) {
  console.error('❌ Environment validation failed in Admin backend:');
  parsed.error.issues.forEach((issue) => {
    console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
  });
  throw new Error('Invalid environment variables. Admin backend cannot start.');
}

export const rawEnv = parsed.data;
export const env = parsed.data;
export type Env = typeof env;
