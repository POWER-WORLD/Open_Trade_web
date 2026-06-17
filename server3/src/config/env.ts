import dotenv from 'dotenv';

dotenv.config();

const rawCors = process.env.CORS_ORIGINS ?? '';
const corsOrigins = rawCors
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5003),
  databaseUrl: process.env.DELIVERY_NEON_DATABASE_URL || process.env.DATABASE_URL || '',
  mongodbUri: process.env.DELIVERY_MONGO_DATABASE_URL || process.env.MONGODB_URI || '',
  mongodbDbName: process.env.MONGODB_DB_NAME || 'opentrade_workforce_db',
  jwtSecret: process.env.JWT_SECRET ?? '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '12h',
  corsOrigins,
};

if (!env.databaseUrl) {
  throw new Error('DATABASE_URL is required');
}

if (!env.mongodbUri) {
  throw new Error('MONGODB_URI is required');
}

if (!env.jwtSecret) {
  throw new Error('JWT_SECRET is required');
}
