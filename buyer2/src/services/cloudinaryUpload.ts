type CloudinaryResourceType = 'image' | 'raw' | 'video' | 'auto';

type UploadFileDirectToCloudinaryArgs = {
  file: File;
  folder?: string;
  resourceType?: CloudinaryResourceType;
  onProgress?: (progress: number) => void;
};

type CloudinaryUploadResult = {
  secureUrl: string;
  publicId?: string;
  resourceType?: string;
  format?: string;
  bytes?: number;
};

type CloudinaryConfig = {
  cloudName: string;
  uploadPreset: string;
};

const DEFAULT_CLOUDINARY_CLOUD_NAME = 'dkq2c6upe';
const DEFAULT_CLOUDINARY_UPLOAD_PRESET = 'openatrade_upload';

function resolveCloudinaryConfig(): CloudinaryConfig {
  const cloudName =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    process.env.NEXT_PUBLIC_VITE_CLOUDINARY_CLOUD_NAME ||
    DEFAULT_CLOUDINARY_CLOUD_NAME;

  const uploadPreset =
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ||
    process.env.NEXT_PUBLIC_CLOUDINARY_UNSIGNED_PRESET ||
    process.env.NEXT_PUBLIC_VITE_CLOUDINARY_UNSIGNED_PRESET ||
    DEFAULT_CLOUDINARY_UPLOAD_PRESET;

  return {
    cloudName,
    uploadPreset,
  };
}

function ensureCloudinaryConfig(): CloudinaryConfig {
  const config = resolveCloudinaryConfig();

  if (!config.cloudName || !config.uploadPreset) {
    throw new Error(
      'Cloudinary upload is not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET.'
    );
  }

  return config;
}

function buildUploadUrl(cloudName: string, resourceType: CloudinaryResourceType): string {
  const safeResourceType = resourceType || 'image';
  return `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${safeResourceType}/upload`;
}

export function uploadFileDirectToCloudinary({
  file,
  folder,
  resourceType = 'image',
  onProgress,
}: UploadFileDirectToCloudinaryArgs): Promise<CloudinaryUploadResult> {
  const { cloudName, uploadPreset } = ensureCloudinaryConfig();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', buildUploadUrl(cloudName, resourceType));

    xhr.upload.onprogress = (event) => {
      if (!onProgress || !event.lengthComputable) {
        return;
      }

      const percentage = Math.min(100, Math.round((event.loaded / event.total) * 100));
      onProgress(percentage);
    };

    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        try {
          const payload = JSON.parse(xhr.responseText) as {
            error?: {
              message?: string;
            };
          };
          reject(new Error(payload?.error?.message || 'Cloudinary upload failed'));
          return;
        } catch {
          reject(new Error('Cloudinary upload failed'));
          return;
        }
      }

      try {
        const payload = JSON.parse(xhr.responseText) as {
          secure_url?: string;
          public_id?: string;
          resource_type?: string;
          format?: string;
          bytes?: number;
        };

        if (!payload.secure_url) {
          reject(new Error('Cloudinary upload response was invalid'));
          return;
        }

        resolve({
          secureUrl: payload.secure_url,
          publicId: payload.public_id,
          resourceType: payload.resource_type,
          format: payload.format,
          bytes: payload.bytes,
        });
      } catch {
        reject(new Error('Cloudinary upload response was invalid'));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Unable to connect to Cloudinary upload endpoint'));
    };

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    if (folder) {
      formData.append('folder', folder);
    }

    xhr.send(formData);
  });
}

export function getCloudinaryConfigStatus(): {
  isConfigured: boolean;
  cloudName: string;
  uploadPreset: string;
} {
  const config = resolveCloudinaryConfig();

  return {
    isConfigured: Boolean(config.cloudName && config.uploadPreset),
    cloudName: config.cloudName,
    uploadPreset: config.uploadPreset,
  };
}
