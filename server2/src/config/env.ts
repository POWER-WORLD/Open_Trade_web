import 'dotenv/config';
import { z } from 'zod';

// Map database URL for Prisma compatibility before validating
if (process.env.BUYER_NEON_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.BUYER_NEON_DATABASE_URL;
}

const envSchema = z.object({
  // Application
  APP_NAME: z.string().default('OpenTrade Buyer'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5002),
  BASE_URL: z.string().url().default('http://localhost:5002'),

  // MongoDB
  BUYER_MONGO_DATABASE_URL: z.string().min(1, 'BUYER_MONGO_DATABASE_URL is required'),
  BUYER_MONGO_DATABASE_NAME: z.string().default('opentrade_buyer_db'),
  BUYER_MONGO_CLUSTER_NAME: z.string().optional(),

  // PostgreSQL
  BUYER_NEON_DATABASE_URL: z.string().min(1, 'BUYER_NEON_DATABASE_URL is required'),
  BUYER_POSTGRES_DATABASE_NAME: z.string().default('neondb'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'), // set via map above

  // Authentication
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_REFRESH_SECRET: z.string().min(16).optional(),
  JWT_EXPIRES_IN: z.string().default('1d'),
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
  SELLER_INTERNAL_API_KEY: z.string().default('opentrade-internal-service-key-2026'),
  BUYER_INTERNAL_API_KEY: z.string().default('opentrade-internal-service-key-2026'),
  DELIVERY_INTERNAL_API_KEY: z.string().default('opentrade-internal-service-key-2026'),
  ADMIN_INTERNAL_API_KEY: z.string().default('opentrade-internal-service-key-2026'),

  // System Specific
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(8).max(15).default(12),
  CORS_ORIGIN: z.string().default('*'),
  SOCKET_PATH: z.string().trim().min(1).default('/socket.io'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Environment validation failed in Buyer backend:');
  parsed.error.issues.forEach((issue) => {
    console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
  });
  throw new Error('Invalid environment variables. Buyer backend cannot start.');
}

export const rawEnv = parsed.data;

export const env = {
  nodeEnv: rawEnv.NODE_ENV,
  port: rawEnv.PORT,
  databaseUrl: rawEnv.DATABASE_URL,
  mongoDatabaseUrl: rawEnv.BUYER_MONGO_DATABASE_URL || null,
  mongoDatabaseName: rawEnv.BUYER_MONGO_DATABASE_NAME,
  sellerBackendApiUrl: rawEnv.SELLER_BACKEND_URL,
  jwtSecret: rawEnv.JWT_SECRET,
  jwtExpiresIn: rawEnv.JWT_EXPIRES_IN,
  jwtRefreshSecret: rawEnv.JWT_REFRESH_SECRET ?? rawEnv.JWT_SECRET,
  jwtRefreshExpiresIn: rawEnv.JWT_REFRESH_EXPIRES_IN,
  bcryptSaltRounds: rawEnv.BCRYPT_SALT_ROUNDS,
  corsOrigins:
    rawEnv.CORS_ORIGIN.trim() === '*'
      ? ['*']
      : rawEnv.CORS_ORIGIN.split(',')
          .map((origin) => origin.trim())
          .filter((origin) => origin.length > 0),
  socketPath: rawEnv.SOCKET_PATH,
  smtpHost: rawEnv.SMTP_HOST ?? null,
  smtpPort: rawEnv.SMTP_PORT ?? null,
  smtpUser: rawEnv.SMTP_USER ?? null,
  smtpPass: rawEnv.SMTP_PASSWORD ?? null,
  smtpFrom: rawEnv.EMAIL_FROM ?? null,
};

export type Env = typeof env;
