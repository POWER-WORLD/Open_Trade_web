import { rawEnv } from './env.js';

export const databaseConfig = {
  mongo: {
    url: rawEnv.SELLER_MONGO_DATABASE_URL,
    databaseName: rawEnv.SELLER_MONGO_DATABASE_NAME,
    clusterName: rawEnv.SELLER_MONGO_CLUSTER_NAME || null,
    communicationUrl: rawEnv.COMMUNICATION_MONGO_DATABASE_URL || null,
    communicationDbName: rawEnv.COMMUNICATION_MONGO_DB_NAME || rawEnv.MESSAGES_MONGODB_DB_NAME || 'opentrade_buyer_db',
  },
  postgres: {
    url: rawEnv.SELLER_NEON_DATABASE_URL,
    databaseName: rawEnv.SELLER_POSTGRES_DATABASE_NAME,
  },
};

export type DatabaseConfig = typeof databaseConfig;
