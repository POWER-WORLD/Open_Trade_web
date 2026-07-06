import { rawEnv } from './env';

export const databaseConfig = {
  mongo: {
    primary: {
      url: rawEnv.ADMIN_MONGO_DATABASE_URL,
      databaseName: rawEnv.ADMIN_MONGO_DATABASE_NAME,
      clusterName: rawEnv.ADMIN_MONGO_CLUSTER_NAME || null,
    },
    workforce: {
      url: rawEnv.WORKFORCE_MONGO_DATABASE_URL || null,
      databaseName: rawEnv.WORKFORCE_MONGO_DATABASE_NAME,
    },
    seller: {
      url: rawEnv.SELLER_MONGO_DATABASE_URL || null,
      databaseName: rawEnv.SELLER_MONGO_DATABASE_NAME,
    },
  },
  postgres: {
    admin: {
      url: rawEnv.ADMIN_NEON_DATABASE_URL || null,
      databaseName: rawEnv.ADMIN_POSTGRES_DATABASE_NAME,
    },
    buyer: {
      url: rawEnv.BUYER_NEON_DATABASE_URL || null,
    },
    delivery: {
      url: rawEnv.DELIVERY_NEON_DATABASE_URL || null,
    },
    seller: {
      url: rawEnv.SELLER_NEON_DATABASE_URL || null,
    },
  },
};

export type DatabaseConfig = typeof databaseConfig;
