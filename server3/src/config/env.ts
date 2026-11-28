import dns from 'node:dns';
import dotenv from 'dotenv';
import { z } from 'zod';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch (e) {}

dotenv.config();

const envSchema = z.object({
  // Application
  APP_NAME: z.string().default('openedtrade Delivery'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5003),
  BASE_URL: z.string().url().default('http://localhost:5003'),

  // MongoDB
  WORKFORCE_MONGO_DATABASE_URL: z.string().optional(),
  DELIVERY_MONGO_DATABASE_URL: z.string().optional(),
  DELIVERY_MONGO_DATABASE_NAME: z.string().default('opentrade_workforce_db'),
  DELIVERY_MONGO_CLUSTER_NAME: z.string().optional(),

  // PostgreSQL (Neon)
  DELIVERY_NEON_DATABASE_URL: z.string().min(1, 'DELIVERY_NEON_DATABASE_URL is required'),
  DELIVERY_POSTGRES_DATABASE_NAME: z.string().default('neondb'),
  PG_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
  PG_IDLE_TIMEOUT_MS: z.coerce.number().int().min(1000).default(30000),
  PG_CONNECTION_TIMEOUT_MS: z.coerce.number().int().min(1000).default(15000),
  PG_STATEMENT_TIMEOUT_MS: z.coerce.number().int().min(1000).default(15000),
  PG_QUERY_TIMEOUT_MS: z.coerce.number().int().min(1000).default(15000),
  PG_IDLE_IN_TX_TIMEOUT_MS: z.coerce.number().int().min(1000).default(10000),
  PG_DNS_CACHE_TTL_MS: z.coerce.number().int().min(5000).default(60000),

  // Authentication
  JWT_SECRET: z.string().min(1, 'JWT_SECRET is required'),
  JWT_REFRESH_SECRET: z.string().optional(),
  JWT_EXPIRES_IN: z.string().default('12h'),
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
  CLOUDINARY_CLOUD_NAME: z.string().optional().default('wlvji4hx'),
  CLOUDINARY_UPLOAD_PRESET: z.string().optional().default('opentrade_upload'),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_API_BASE_URL: z.string().optional().default('https://api.cloudinary.com/v1_1/wlvji4hx'),
  CLOUDINARY_DELIVERY_BASE_URL: z.string().optional().default('https://res.cloudinary.com/wlvji4hx'),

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

  // Production Vercel & Domain URLs
  DELIVERY_VERCEL_FRONTEND_URL: z.string().optional().default('https://openedtradedeliver.vercel.app'),
  DELIVERY_VERCEL_BACKEND_URL: z.string().optional().default('https://open-trade-web3.vercel.app'),
  DELIVERY_AGENT_DOMAIN_COM: z.string().optional().default('https://deliveryagent.openedtrade.com'),
  DELIVERY_AGENT_DOMAIN_IN: z.string().optional().default('https://deliveryagent.openedtrade.in'),
  SERVICE_EXECUTER_DOMAIN_COM: z.string().optional().default('https://serviceexecuter.openedtrade.com'),
  SERVICE_EXECUTER_DOMAIN_IN: z.string().optional().default('https://serviceexecuter.openedtrade.in'),

  // Social Media URLs
  SOCIAL_INSTAGRAM_URL: z.string().optional().default('https://www.instagram.com/openedtrade/'),
  SOCIAL_FACEBOOK_URL: z.string().optional().default('https://www.facebook.com/openedtrade/'),
  SOCIAL_LINKEDIN_URL: z.string().optional().default('https://www.linkedin.com/company/openedtrade/'),
  SOCIAL_TWITTER_URL: z.string().optional().default('https://x.com/Openedtradein/'),
  SOCIAL_YOUTUBE_URL: z.string().optional().default('https://www.youtube.com/@Openedtrade'),

  // Internal APIs
  INTERNAL_SERVICE_KEY: z.string().optional(),
  SELLER_INTERNAL_API_KEY: z.string().default('openedtrade-internal-service-key-2026'),
  BUYER_INTERNAL_API_KEY: z.string().default('openedtrade-internal-service-key-2026'),
  DELIVERY_INTERNAL_API_KEY: z.string().default('openedtrade-internal-service-key-2026'),
  ADMIN_INTERNAL_API_KEY: z.string().default('openedtrade-internal-service-key-2026'),

  // System Specific
  CORS_ORIGINS: z.string().default('http://localhost:3003,http://127.0.0.1:3003,https://openedtradedeliver.vercel.app,https://open-trade-web3.vercel.app,https://deliveryagent.openedtrade.com,https://deliveryagent.openedtrade.in,https://serviceexecuter.openedtrade.com,https://serviceexecuter.openedtrade.in'),
  ADMIN_API_URL: z.string().default('http://localhost:5004/admin'),
  ADMIN_SECRET_KEY: z.string().default('workforce-control-secret-key-2024'),
});

const parsed = envSchema.safeParse(process.env);

export const envValidation = {
  isValid: parsed.success,
  issues: parsed.success ? [] : parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
};

if (!parsed.success) {
  const issues = envValidation.issues.map((i) => `  • ${i}`).join('\n');
  const message = `[env] Invalid environment variables in Delivery backend:\n${issues}`;
  console.error(message);
  throw new Error(message);
}

export const rawEnv = parsed.data;

const resolvedMongoDatabaseUrl =
  rawEnv.DELIVERY_MONGO_DATABASE_URL ||
  rawEnv.WORKFORCE_MONGO_DATABASE_URL ||
  'mongodb+srv://workforce_user_31:workforce_user_31@opentrade-workforce.bweghe1.mongodb.net/?appName=opentrade-workforce';

export const env = {
  nodeEnv: rawEnv.NODE_ENV,
  port: rawEnv.PORT,
  databaseUrl: rawEnv.DELIVERY_NEON_DATABASE_URL,
  mongodbUri: resolvedMongoDatabaseUrl,
  mongodbDbName: rawEnv.DELIVERY_MONGO_DATABASE_NAME,
  jwtSecret: rawEnv.JWT_SECRET,
  jwtExpiresIn: rawEnv.JWT_EXPIRES_IN,
  corsOrigins: rawEnv.CORS_ORIGINS
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
  internalApiKey: rawEnv.DELIVERY_INTERNAL_API_KEY,
};

export type Env = typeof env;
