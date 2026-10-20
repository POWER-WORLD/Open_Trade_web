import { rawEnv } from './env.js';

export const databaseConfig = {
  mongo: {
    url: rawEnv.SELLER_MONGO_DATABASE_URL,
    databaseName: rawEnv.SELLER_MONGO_DATABASE_NAME,
    clusterName: rawEnv.SELLER_MONGO_CLUSTER_NAME || null,
    communicationUrl: rawEnv.COMMUNICATION_MONGO_DATABASE_URL || rawEnv.SELLER_MONGO_DATABASE_URL,
    communicationDbName: rawEnv.COMMUNICATION_MONGO_DB_NAME || rawEnv.SELLER_MONGO_DATABASE_NAME || 'opentrade_seller_db',
  },
  postgres: {
    url: rawEnv.SELLER_NEON_DATABASE_URL,
    databaseName: rawEnv.SELLER_POSTGRES_DATABASE_NAME,
  },
};

export default databaseConfig;
