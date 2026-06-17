import { PrismaClient } from '@prisma/client';

const sellerDatabaseUrl = process.env.SELLER_NEON_DATABASE_URL || process.env.SELLER_DATABASE_URL || process.env.POSTGRE_SELLER_DATABASE_URL;

if (!sellerDatabaseUrl) {
  throw new Error('SELLER_NEON_DATABASE_URL or SELLER_DATABASE_URL environment variable is not set');
}

const sellerPrisma = new PrismaClient({
  datasources: {
    db: {
      url: sellerDatabaseUrl,
    },
  },
});

export default sellerPrisma;