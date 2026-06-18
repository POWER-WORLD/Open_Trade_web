import { PrismaClient } from '@prisma/client';
import { databaseConfig } from '../config/database.config';

const sellerDatabaseUrl = databaseConfig.postgres.seller.url;

if (!sellerDatabaseUrl) {
  throw new Error('SELLER_NEON_DATABASE_URL is not set in databaseConfig');
}

const sellerPrisma = new PrismaClient({
  datasources: {
    db: {
      url: sellerDatabaseUrl,
    },
  },
});

export default sellerPrisma;