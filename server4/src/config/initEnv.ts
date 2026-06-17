import dotenv from 'dotenv';
dotenv.config();

if (process.env.BUYER_NEON_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.BUYER_NEON_DATABASE_URL;
}

// Map admin-specific MongoDB env variables
if (process.env.ADMIN_MONGO_DATABASE_URL) {
  process.env.MONGODB_URI = process.env.ADMIN_MONGO_DATABASE_URL;
}
