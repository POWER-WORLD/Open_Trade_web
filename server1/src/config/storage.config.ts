import { rawEnv } from './env.js';

export const storageConfig = {
  cloudinary: {
    cloudName: rawEnv.CLOUDINARY_CLOUD_NAME || null,
    apiKey: rawEnv.CLOUDINARY_API_KEY || null,
    apiSecret: rawEnv.CLOUDINARY_API_SECRET || null,
  },
};

export type StorageConfig = typeof storageConfig;
