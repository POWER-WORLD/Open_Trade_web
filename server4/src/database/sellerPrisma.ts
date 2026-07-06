import { PrismaClient } from '@prisma/client';
import { databaseConfig } from '../config/database.config';

const sellerDatabaseUrl = databaseConfig.postgres.seller.url;

let sellerPrisma: PrismaClient | any = null;

if (sellerDatabaseUrl) {
  sellerPrisma = new PrismaClient({
    datasources: {
      db: {
        url: sellerDatabaseUrl,
      },
    },
  });
} else {
  console.info('ℹ️  SELLER_NEON_DATABASE_URL not configured for server4. Using inter-service REST APIs for seller data.');
  sellerPrisma = new Proxy({}, {
    get() {
      throw new Error('Direct cross-database access via sellerPrisma is disabled. Use sellerApiClient REST endpoints instead.');
    }
  });
}

export default sellerPrisma;