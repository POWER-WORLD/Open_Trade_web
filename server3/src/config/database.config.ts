import { rawEnv } from './env';

export const databaseConfig = {
  mongo: {
    url: rawEnv.DELIVERY_MONGO_DATABASE_URL,
    databaseName: rawEnv.DELIVERY_MONGO_DATABASE_NAME,
    clusterName: rawEnv.DELIVERY_MONGO_CLUSTER_NAME || null,
  },
  postgres: {
    url: rawEnv.DELIVERY_NEON_DATABASE_URL,
    databaseName: rawEnv.DELIVERY_POSTGRES_DATABASE_NAME,
  },
};

export type DatabaseConfig = typeof databaseConfig;
