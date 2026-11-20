import dns from 'node:dns';
import dotenv from 'dotenv';
import { z } from 'zod';

try {
  dns.setDefaultResultOrder('verbatim');
} catch (e) {}

dotenv.config();

// Resolve standard cloud & Vercel environment variable aliases
const resolvedPostgresUrl =
  process.env.SELLER_NEON_DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.DATABASE_URL ||
  process.env.NEON_DATABASE_URL ||
  '';

const resolvedMongoUrl =
  process.env.SELLER_MONGO_DATABASE_URL ||
  process.env.MONGODB_URI ||
  process.env.MONGO_URL ||
  '';

const resolvedJwtSecret =
  process.env.JWT_SECRET ||
  (process.env.NODE_ENV === 'production' ? '' : 'openedtrade-seller-jwt-secret-dev');

const envSchema = z.object({
  // Application
  APP_NAME: z.string().default('openedtrade Seller'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5001),
  BASE_URL: z.string().url().default('http://localhost:5001'),

  // MongoDB
  SELLER_MONGO_DATABASE_URL: z.string().default(resolvedMongoUrl),
  SELLER_MONGO_DATABASE_NAME: z.string().default('opentrade_seller_db'),
  SELLER_MONGO_CLUSTER_NAME: z.string().optional(),

  // PostgreSQL
  SELLER_NEON_DATABASE_URL: z.string().default(resolvedPostgresUrl),
  SELLER_POSTGRES_DATABASE_NAME: z.string().default('neondb'),

  // Authentication
  JWT_SECRET: z.string().default(resolvedJwtSecret),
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

  // Storage (Cloudinary)
  CLOUDINARY_CLOUD_NAME: z.string().default('wlvji4hx'),
  CLOUDINARY_UPLOAD_PRESET: z.string().default('opentrade_upload'),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_API_BASE_URL: z.string().default('https://api.cloudinary.com/v1_1/wlvji4hx'),
  CLOUDINARY_DELIVERY_BASE_URL: z.string().default('https://res.cloudinary.com/wlvji4hx'),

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
  SELLER_INTERNAL_API_KEY: z.string().default('openedtrade-internal-service-key-2026'),
  BUYER_INTERNAL_API_KEY: z.string().default('openedtrade-internal-service-key-2026'),
  DELIVERY_INTERNAL_API_KEY: z.string().default('openedtrade-internal-service-key-2026'),
  ADMIN_INTERNAL_API_KEY: z.string().default('openedtrade-internal-service-key-2026'),

  // System Specific
  ALLOWED_ORIGINS: z
    .string()
    .default(
      'http://localhost:3001,http://127.0.0.1:3001,http://localhost:3000,http://localhost:3002,http://localhost:5001,https://openedtradeseller.vercel.app,https://seller.openedtrade.com,https://seller.openedtrade.in,https://open-trade-web1.vercel.app,https://openedtrade.com,https://openedtrade.in,https://*.vercel.app,https://*.openedtrade.com,https://*.openedtrade.in'
    ),
  MESSAGES_MONGODB_DB_NAME: z.string().default('messages'),
  COMMUNICATION_MONGO_DATABASE_URL: z.string().optional(),
  COMMUNICATION_MONGO_DB_NAME: z.string().default('opentrade_seller_db'),
});

const parsed = envSchema.safeParse({
  ...process.env,
  SELLER_MONGO_DATABASE_URL: resolvedMongoUrl,
  SELLER_NEON_DATABASE_URL: resolvedPostgresUrl,
  JWT_SECRET: resolvedJwtSecret,
});

export const envValidation = {
  isValid: parsed.success,
  issues: parsed.success ? [] : parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
};

if (!parsed.success) {
  const issuesList = envValidation.issues.map((i) => `  • ${i}`).join('\n');
  console.warn(`[env] Configuration warning: Some environment variables may be missing or invalid:\n${issuesList}`);
}

export const rawEnv = parsed.success
  ? parsed.data
  : {
      ...envSchema.parse({
        SELLER_MONGO_DATABASE_URL: resolvedMongoUrl || 'mongodb://localhost:27017/opentrade_seller_db',
        SELLER_NEON_DATABASE_URL: resolvedPostgresUrl || '',
        JWT_SECRET: resolvedJwtSecret || 'openedtrade-seller-jwt-secret-dev',
      }),
    };

export const env = {
  port: rawEnv.PORT,
  nodeEnv: rawEnv.NODE_ENV,
  socketPath: '/socket.io',
  redisUrl: rawEnv.REDIS_URL || '',
  jwtSecret: rawEnv.JWT_SECRET,
  jwtExpiresIn: rawEnv.JWT_EXPIRES_IN,
  postgresUrl: rawEnv.SELLER_NEON_DATABASE_URL,
  buyerBackendApiUrl: rawEnv.BUYER_BACKEND_URL,
  internalServiceKey: rawEnv.SELLER_INTERNAL_API_KEY,
  mongodbUrl: rawEnv.SELLER_MONGO_DATABASE_URL,
  mongodbDbName: rawEnv.SELLER_MONGO_DATABASE_NAME,
  allowedOrigins: rawEnv.ALLOWED_ORIGINS
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  smtpHost: rawEnv.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: rawEnv.SMTP_PORT || 587,
  smtpSecure: String(rawEnv.SMTP_PORT === 465),
  smtpUser: rawEnv.SMTP_USER || '',
  smtpPass: rawEnv.SMTP_PASSWORD || '',
  smtpFrom: rawEnv.EMAIL_FROM || '',
};

export default env;
