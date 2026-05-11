const CLOUDINARY_CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '';
const CLOUDINARY_UNSIGNED_PRESET =
  process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || process.env.NEXT_PUBLIC_CLOUDINARY_UNSIGNED_PRESET || '';

const buildUploadUrl = ({ resourceType }) => {
  const safeResourceType = resourceType || 'image';
  return `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${safeResourceType}/upload`;
};

const ensureCloudinaryConfig = () => {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UNSIGNED_PRESET) {
    throw new Error(
      'Cloudinary is not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET.',
    );
  }
};

export const uploadFileDirectToCloudinary = ({
  file,
  folder,
  resourceType = 'image',
  onProgress
}) => {
  ensureCloudinaryConfig();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', buildUploadUrl({ resourceType }));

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
          const payload = JSON.parse(xhr.responseText);
          const message = payload?.error?.message || 'Cloudinary upload failed';
          reject(new Error(message));
          return;
        } catch {
          reject(new Error('Cloudinary upload failed'));
          return;
        }
      }

      try {
        const payload = JSON.parse(xhr.responseText);
        resolve({
          secureUrl: payload.secure_url,
          publicId: payload.public_id,
          resourceType: payload.resource_type,
          format: payload.format,
          bytes: payload.bytes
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
    formData.append('upload_preset', CLOUDINARY_UNSIGNED_PRESET);
    if (folder) {
      formData.append('folder', folder);
    }

    xhr.send(formData);
  });
};

export const getCloudinaryConfigStatus = () => ({
  isConfigured: Boolean(CLOUDINARY_CLOUD_NAME && CLOUDINARY_UNSIGNED_PRESET),
  cloudName: CLOUDINARY_CLOUD_NAME,
  unsignedPreset: CLOUDINARY_UNSIGNED_PRESET
});
