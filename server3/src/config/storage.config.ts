import { rawEnv } from './env';

export const storageConfig = {
  cloudinary: {
    // Canonical OpenTrade standardized keys
    cloud_name: rawEnv.CLOUDINARY_CLOUD_NAME || 'wlvji4hx',
    upload_preset: rawEnv.CLOUDINARY_UPLOAD_PRESET || 'opentrade_upload',
    api_key: rawEnv.CLOUDINARY_API_KEY || null,
    api_secret: rawEnv.CLOUDINARY_API_SECRET || null,
    api_base_url: rawEnv.CLOUDINARY_API_BASE_URL || 'https://api.cloudinary.com/v1_1/wlvji4hx',
    delivery_base_url: rawEnv.CLOUDINARY_DELIVERY_BASE_URL || 'https://res.cloudinary.com/wlvji4hx',

    // CamelCase backward-compatibility aliases
    cloudName: rawEnv.CLOUDINARY_CLOUD_NAME || 'wlvji4hx',
    uploadPreset: rawEnv.CLOUDINARY_UPLOAD_PRESET || 'opentrade_upload',
    apiKey: rawEnv.CLOUDINARY_API_KEY || null,
    apiSecret: rawEnv.CLOUDINARY_API_SECRET || null,
    apiBaseUrl: rawEnv.CLOUDINARY_API_BASE_URL || 'https://api.cloudinary.com/v1_1/wlvji4hx',
    deliveryBaseUrl: rawEnv.CLOUDINARY_DELIVERY_BASE_URL || 'https://res.cloudinary.com/wlvji4hx',
  },
};

export type StorageConfig = typeof storageConfig;
export default storageConfig;
