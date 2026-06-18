import { rawEnv } from './env';

export const databaseConfig = {
  mongo: {
    url: rawEnv.BUYER_MONGO_DATABASE_URL,
    databaseName: rawEnv.BUYER_MONGO_DATABASE_NAME,
    clusterName: rawEnv.BUYER_MONGO_CLUSTER_NAME || null,
  },
  postgres: {
    url: rawEnv.BUYER_NEON_DATABASE_URL,
    databaseName: rawEnv.BUYER_POSTGRES_DATABASE_NAME,
  },
};

export type DatabaseConfig = typeof databaseConfig;
