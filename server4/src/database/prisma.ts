import { PrismaClient } from '@prisma/client';
import { databaseConfig } from '../config/database.config';

const workforceDatabaseUrl = databaseConfig.postgres.delivery.url?.trim();

const prisma = new PrismaClient(
  workforceDatabaseUrl
    ? {
      datasources: {
        db: {
          url: workforceDatabaseUrl,
        },
      },
    }
    : undefined,
);

export default prisma;
