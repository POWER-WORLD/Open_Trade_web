import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5001),
  nodeEnv: process.env.NODE_ENV || 'development',
  socketPath: process.env.SOCKET_PATH || '/socket.io',
  redisUrl: process.env.REDIS_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'replace_this_secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  postgresUrl: process.env.SELLER_NEON_DATABASE_URL || process.env.POSTGRES_URL,
  buyerBackendApiUrl: process.env.BUYER_BACKEND_API_URL || 'http://localhost:5002/api/internal',
  internalServiceKey: process.env.INTERNAL_SERVICE_KEY || 'opentrade-internal-service-key-2026',
  mongodbUrl: process.env.SELLER_MONGO_DATABASE_URL || process.env.MONGODB_URL,
  mongodbDbName: process.env.MONGODB_DB_NAME || 'opentrade_seller_db',
  allowedOrigins: (
    process.env.ALLOWED_ORIGINS ||
    'http://localhost:3001,http://127.0.0.1:3001'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpSecure: process.env.SMTP_SECURE || 'false',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || ''
};

export const validateEnv = () => {
  const required = ['postgresUrl', 'mongodbUrl', 'jwtSecret'];
  const missing = required.filter((key) => !env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
};
