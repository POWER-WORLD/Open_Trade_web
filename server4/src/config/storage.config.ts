import { rawEnv } from './env';

export const storageConfig = {
  cloudinary: {
    // Canonical OpenTrade standardized keys
    cloud_name: rawEnv.CLOUDINARY_CLOUD_NAME || 'wlvji4hx',
    upload_preset: rawEnv.CLOUDINARY_UPLOAD_PRESET || 'opentrade_upload',
    api_key: rawEnv.CLOUDINARY_API_KEY || null,
    api_secret: rawEnv.CLOUDINARY_API_SECRET || null,
    api_base_url: 'https://api.cloudinary.com/v1_1/wlvji4hx',
    delivery_base_url: 'https://res.cloudinary.com/wlvji4hx',

    // CamelCase backward-compatibility aliases
    cloudName: rawEnv.CLOUDINARY_CLOUD_NAME || 'wlvji4hx',
    uploadPreset: rawEnv.CLOUDINARY_UPLOAD_PRESET || 'opentrade_upload',
    apiKey: rawEnv.CLOUDINARY_API_KEY || null,
    apiSecret: rawEnv.CLOUDINARY_API_SECRET || null,
  },
};

export type StorageConfig = typeof storageConfig;
export default storageConfig;
