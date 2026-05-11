import 'dotenv/config';

import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5002),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  MONGO_DATABASE_URL: z.string().trim().min(1).optional(),
  MONGO_DATABASE_NAME: z.string().trim().min(1).default('messages'),
  POSTGRE_SELLER_DATABASE_URL: z.string().trim().min(1).optional(),
  MONGO_SELLER_DATABASE_URL: z.string().trim().min(1).optional(),
  MONGO_SELLER_DATABASE_NAME: z.string().trim().min(1).default('my_market'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  JWT_REFRESH_SECRET: z.string().min(16).optional(),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(8).max(15).default(12),
  CORS_ORIGIN: z.string().default('*'),
  SOCKET_PATH: z.string().trim().min(1).default('/socket.io'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
  throw new Error(`Invalid environment configuration: ${issues}`);
}

const rawEnv = parsed.data;

export const env = {
  nodeEnv: rawEnv.NODE_ENV,
  port: rawEnv.PORT,
  databaseUrl: rawEnv.DATABASE_URL,
  mongoDatabaseUrl: rawEnv.MONGO_DATABASE_URL ?? null,
  mongoDatabaseName: rawEnv.MONGO_DATABASE_NAME,
  sellerPostgresDatabaseUrl: rawEnv.POSTGRE_SELLER_DATABASE_URL ?? null,
  sellerMongoDatabaseUrl: rawEnv.MONGO_SELLER_DATABASE_URL ?? null,
  sellerMongoDatabaseName: rawEnv.MONGO_SELLER_DATABASE_NAME,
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
};

export type Env = typeof env;
