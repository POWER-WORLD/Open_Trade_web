import { rawEnv } from './env.js';

export const databaseConfig = {
  mongo: {
    url: rawEnv.SELLER_MONGO_DATABASE_URL,
    databaseName: rawEnv.SELLER_MONGO_DATABASE_NAME,
    clusterName: rawEnv.SELLER_MONGO_CLUSTER_NAME || null,
    communicationDbName: rawEnv.MESSAGES_MONGODB_DB_NAME,
  },
  postgres: {
    url: rawEnv.SELLER_NEON_DATABASE_URL,
    databaseName: rawEnv.SELLER_POSTGRES_DATABASE_NAME,
  },
};

export type DatabaseConfig = typeof databaseConfig;
