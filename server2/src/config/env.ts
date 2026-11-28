import dns from 'node:dns';
import 'dotenv/config';
import { z } from 'zod';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignored: Node runtime fallback when setDefaultResultOrder is not supported
}

const envSchema = z.object({
  // Application
  APP_NAME: z.string().default('openedtrade Buyer'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).optional(),
  PORT: z.coerce.number().int().positive().default(5002),
  BASE_URL: z.string().url().default('http://localhost:5002'),
  CATALOG_CACHE_TTL_MS: z.coerce.number().int().min(0).default(60000),

  // MongoDB
  BUYER_MONGO_DATABASE_URL: z.string().min(1, 'BUYER_MONGO_DATABASE_URL is required'),
  BUYER_MONGO_DATABASE_NAME: z.string().default('opentrade_buyer_db'),
  BUYER_MONGO_CLUSTER_NAME: z.string().optional(),

  // PostgreSQL
  BUYER_NEON_DATABASE_URL: z.string().min(1, 'BUYER_NEON_DATABASE_URL is required'),
  BUYER_POSTGRES_DATABASE_NAME: z.string().default('neondb'),
  

  // Authentication
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_REFRESH_SECRET: z.string().min(16).optional(),
  JWT_EXPIRES_IN: z.string().default('1d'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  // Cookies
  COOKIE_SECRET: z.string().optional(),

  // Email
  SMTP_HOST: z.string().min(1, 'SMTP_HOST is required'),
  SMTP_PORT: z.coerce.number().int().positive('SMTP_PORT must be a positive integer'),
  SMTP_USER: z.string().min(1, 'SMTP_USER is required'),
  SMTP_PASS: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().optional(),
  EMAIL_FROM: z.string().optional(),

  // OTP Configuration
  OTP_EXPIRES_MINUTES: z.coerce.number().int().positive().default(10),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().positive().default(60),
  OTP_MAX_RESEND_COUNT: z.coerce.number().int().positive().default(3),

  // Redis
  REDIS_URL: z.string().optional(),

  // Storage
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_UPLOAD_PRESET: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_API_BASE_URL: z.string().optional(),
  CLOUDINARY_DELIVERY_BASE_URL: z.string().optional(),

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
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(8).max(15).default(12),
  CORS_ORIGIN: z.string().default('*'),
  SOCKET_PATH: z.string().trim().min(1).default('/socket.io'),
}).superRefine((data, ctx) => {
  if (!data.SMTP_PASS && !data.SMTP_PASSWORD) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Either SMTP_PASS or SMTP_PASSWORD is required',
      path: ['SMTP_PASS'],
    });
  }
  if (!data.SMTP_FROM && !data.EMAIL_FROM) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Either SMTP_FROM or EMAIL_FROM is required',
      path: ['SMTP_FROM'],
    });
  }
});

const parsed = envSchema.safeParse(process.env);

export const envValidation = {
  isValid: parsed.success,
  issues: parsed.success ? [] : parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
};

if (!parsed.success) {
  const issues = envValidation.issues.map((i) => `  • ${i}`).join('\n');
  const message = `[env] Invalid environment variables:\n${issues}`;
  console.error(message);
  throw new Error(message);
}

export const rawEnv = parsed.data;

export const env = {
  nodeEnv: rawEnv.NODE_ENV,
  logLevel:
    rawEnv.LOG_LEVEL ??
    (rawEnv.NODE_ENV === 'test' ? 'silent' : rawEnv.NODE_ENV === 'production' ? 'info' : 'warn'),
  port: rawEnv.PORT,
  catalogCacheTtlMs: rawEnv.CATALOG_CACHE_TTL_MS,
  redisUrl: rawEnv.REDIS_URL?.trim() || null,
  databaseUrl: rawEnv.BUYER_NEON_DATABASE_URL,  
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
  smtpHost: rawEnv.SMTP_HOST,
  smtpPort: rawEnv.SMTP_PORT,
  smtpUser: rawEnv.SMTP_USER,
  smtpPass: (rawEnv.SMTP_PASS || rawEnv.SMTP_PASSWORD)!,
  smtpFrom: (rawEnv.SMTP_FROM || rawEnv.EMAIL_FROM)!,
  otpExpiresMinutes: rawEnv.OTP_EXPIRES_MINUTES,
  otpMaxAttempts: rawEnv.OTP_MAX_ATTEMPTS,
  otpResendCooldownSeconds: rawEnv.OTP_RESEND_COOLDOWN_SECONDS,
  otpMaxResendCount: rawEnv.OTP_MAX_RESEND_COUNT,
};

export type Env = typeof env;
