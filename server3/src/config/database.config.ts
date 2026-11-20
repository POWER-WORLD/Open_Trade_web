import { rawEnv } from './env';

const mongoUrl =
  rawEnv.DELIVERY_MONGO_DATABASE_URL ||
  rawEnv.WORKFORCE_MONGO_DATABASE_URL ||
  'mongodb+srv://workforce_user_31:workforce_user_31@opentrade-workforce.bweghe1.mongodb.net/?appName=opentrade-workforce';

export const databaseConfig = {
  mongo: {
    url: mongoUrl,
    databaseName: rawEnv.DELIVERY_MONGO_DATABASE_NAME,
    clusterName: rawEnv.DELIVERY_MONGO_CLUSTER_NAME || 'opentrade-workforce',
  },
  postgres: {
    url: rawEnv.DELIVERY_NEON_DATABASE_URL,
    databaseName: rawEnv.DELIVERY_POSTGRES_DATABASE_NAME,
  },
};

export type DatabaseConfig = typeof databaseConfig;
