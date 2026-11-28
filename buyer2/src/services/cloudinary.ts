/**
 * OpenTrade Unified Cloudinary Storage Service
 * Global Standard Implementation across all four platforms:
 * - seller1 (Seller Web Application)
 * - buyer2 (Buyer Marketplace Application)
 * - deliver3 (Delivery & Workforce Operations Application)
 * - admin (Centralized Platform Administration)
 *
 * Governed by OPENTRADE_NAMING_STANDARD:
 * - ONE ENTITY -> ONE CANONICAL NAME -> ALL FOUR PLATFORMS
 */

export type CloudinaryResourceType = 'image' | 'raw' | 'video' | 'auto';

export interface CloudinaryUploadOptions {
  file: File | Blob;
  folder?: string;
  resourceType?: CloudinaryResourceType;
  publicId?: string;
  tags?: string[];
  onProgress?: (percentage: number) => void;
}

export interface CloudinaryUploadResult {
  // Canonical OpenTrade standardized keys
  secure_url: string;
  public_id: string;
  resource_type: string;
  format?: string;
  bytes?: number;
  width?: number;
  height?: number;
  created_at?: string;

  // Backward-compatibility aliases
  secureUrl: string;
  publicId: string;
  resourceType: string;

  // Index signature for arbitrary metadata
  [key: string]: unknown;
}

export interface CloudinaryConfig {
  cloud_name: string;
  upload_preset: string;
  // Compatibility aliases
  cloudName: string;
  uploadPreset: string;
}

export interface CloudinaryConfigStatus {
  is_configured: boolean;
  cloud_name: string;
  upload_preset: string;
  // Compatibility aliases
  isConfigured: boolean;
  cloudName: string;
  uploadPreset: string;
  unsignedPreset: string;
}

export interface CloudinaryTransformationOptions {
  width?: number;
  height?: number;
  crop?: 'fill' | 'fit' | 'limit' | 'thumb' | 'scale' | 'pad';
  gravity?: 'center' | 'face' | 'auto';
  quality?: 'auto' | number;
  format?: 'auto' | 'webp' | 'jpg' | 'png';
  rawTransformations?: string;
}

/**
 * Standardized Canonical Cloudinary Asset Folders
 */
export const CLOUDINARY_FOLDERS = {
  // Products & Catalogs
  PRODUCTS: 'opentrade/products',
  SERVICES: 'opentrade/services',

  // Shop & Business
  SHOPS: 'opentrade/shops',
  SHOP_LOGOS: 'opentrade/shops/logos',
  SHOP_BANNERS: 'opentrade/shops/banners',
  SHOP_GALLERY: 'opentrade/shops/gallery',

  // Sellers
  SELLERS: 'opentrade/sellers',
  SELLERS_AVATARS: 'opentrade/sellers/avatars',
  SELLERS_DOCUMENTS: 'opentrade/sellers/documents',
  SELLERS_PAYMENTS: 'opentrade/sellers/payments',

  // Buyers
  BUYERS: 'opentrade/buyers',
  BUYERS_AVATARS: 'opentrade/buyers/avatars',

  // Delivery & Workforce
  DELIVERY_DOCUMENTS: 'opentrade/delivery/documents',
  DELIVERY_PROOFS: 'opentrade/delivery/proofs',
  SERVICE_COMPLETIONS: 'opentrade/services/completions',

  // Communications & General
  MESSAGES: 'opentrade/messages',
  ADMIN_ASSETS: 'opentrade/admin/assets',
} as const;

export const DEFAULT_CLOUDINARY_CLOUD_NAME = 'wlvji4hx';
export const DEFAULT_CLOUDINARY_UPLOAD_PRESET = 'opentrade_upload';
export const CLOUDINARY_HOST = 'res.cloudinary.com';

/**
 * Resolves active Cloudinary configuration from environment variables
 * with production fallbacks.
 */
export function resolveCloudinaryConfig(): CloudinaryConfig {
  const cloud_name =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    DEFAULT_CLOUDINARY_CLOUD_NAME;

  const upload_preset =
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ||
    process.env.NEXT_PUBLIC_CLOUDINARY_UNSIGNED_PRESET ||
    DEFAULT_CLOUDINARY_UPLOAD_PRESET;

  return {
    cloud_name,
    upload_preset,
    cloudName: cloud_name,
    uploadPreset: upload_preset,
  };
}

/**
 * Ensures required Cloudinary configuration is present or throws a descriptive error.
 */
export function ensureCloudinaryConfig(): CloudinaryConfig {
  const config = resolveCloudinaryConfig();

  if (!config.cloud_name || !config.upload_preset) {
    throw new Error(
      'Cloudinary upload is not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET.'
    );
  }

  return config;
}

/**
 * Returns configuration readiness status for UI and diagnostics.
 */
export function getCloudinaryConfigStatus(): CloudinaryConfigStatus {
  const config = resolveCloudinaryConfig();
  const is_configured = Boolean(config.cloud_name && config.upload_preset);

  return {
    is_configured,
    cloud_name: config.cloud_name,
    upload_preset: config.upload_preset,
    isConfigured: is_configured,
    cloudName: config.cloud_name,
    uploadPreset: config.upload_preset,
    unsignedPreset: config.upload_preset,
  };
}

/**
 * Builds the direct REST API endpoint for Cloudinary unsigned upload.
 */
export function buildUploadEndpoint(
  cloud_name: string,
  resource_type: CloudinaryResourceType = 'auto'
): string {
  const safeResourceType = resource_type || 'auto';
  return `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud_name)}/${encodeURIComponent(safeResourceType)}/upload`;
}

/**
 * Core upload handler supporting File and Blob with progress tracking.
 */
export function uploadFileToCloudinary({
  file,
  folder,
  resourceType = 'auto',
  publicId,
  tags,
  onProgress,
}: CloudinaryUploadOptions): Promise<CloudinaryUploadResult> {
  const { cloud_name, upload_preset } = ensureCloudinaryConfig();

  return new Promise((resolve, reject) => {
    // Browser environment with XMLHttpRequest for upload progress tracking
    if (typeof XMLHttpRequest !== 'undefined') {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', buildUploadEndpoint(cloud_name, resourceType));

      xhr.upload.onprogress = (event) => {
        if (!onProgress || !event.lengthComputable) return;
        const percentage = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(percentage);
      };

      xhr.onload = () => {
        if (xhr.status < 200 || xhr.status >= 300) {
          try {
            const payload = JSON.parse(xhr.responseText) as { error?: { message?: string } };
            reject(new Error(payload?.error?.message || `Cloudinary upload failed with status ${xhr.status}`));
          } catch {
            reject(new Error(`Cloudinary upload failed with status ${xhr.status}`));
          }
          return;
        }

        try {
          const payload = JSON.parse(xhr.responseText) as {
            secure_url?: string;
            public_id?: string;
            resource_type?: string;
            format?: string;
            bytes?: number;
            width?: number;
            height?: number;
            created_at?: string;
          };

          if (!payload.secure_url) {
            reject(new Error('Cloudinary upload response was missing secure_url'));
            return;
          }

          const public_id = payload.public_id || '';
          const resolved_resource_type =
            payload.resource_type || (resourceType === 'auto' ? 'image' : resourceType);

          resolve({
            secure_url: payload.secure_url,
            public_id,
            resource_type: resolved_resource_type,
            format: payload.format,
            bytes: payload.bytes,
            width: payload.width,
            height: payload.height,
            created_at: payload.created_at,
            secureUrl: payload.secure_url,
            publicId: public_id,
            resourceType: resolved_resource_type,
          });
        } catch {
          reject(new Error('Cloudinary upload response was invalid JSON'));
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network error: Unable to connect to Cloudinary upload endpoint'));
      };

      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', upload_preset);

      if (folder) {
        formData.append('folder', folder);
      }
      if (publicId) {
        formData.append('public_id', publicId);
      }
      if (tags && tags.length > 0) {
        formData.append('tags', tags.join(','));
      }

      xhr.send(formData);
    } else {
      // Fallback for non-XHR environments (e.g. Node/fetch)
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', upload_preset);

      if (folder) {
        formData.append('folder', folder);
      }
      if (publicId) {
        formData.append('public_id', publicId);
      }
      if (tags && tags.length > 0) {
        formData.append('tags', tags.join(','));
      }

      fetch(buildUploadEndpoint(cloud_name, resourceType), {
        method: 'POST',
        body: formData,
      })
        .then(async (res) => {
          if (!res.ok) {
            const text = await res.text();
            throw new Error(`Cloudinary upload failed: ${res.status} ${text}`);
          }
          return res.json();
        })
        .then((payload) => {
          if (!payload.secure_url) {
            throw new Error('Cloudinary upload response was missing secure_url');
          }
          const public_id = payload.public_id || '';
          const resolved_resource_type =
            payload.resource_type || (resourceType === 'auto' ? 'image' : resourceType);
          resolve({
            secure_url: payload.secure_url,
            public_id,
            resource_type: resolved_resource_type,
            format: payload.format,
            bytes: payload.bytes,
            width: payload.width,
            height: payload.height,
            created_at: payload.created_at,
            secureUrl: payload.secure_url,
            publicId: public_id,
            resourceType: resolved_resource_type,
          });
        })
        .catch(reject);
    }
  });
}

/**
 * Convenience method to upload an image and return only its secure URL string.
 */
export async function uploadImageToCloudinary(
  file: File,
  folder?: string,
  onProgress?: (percentage: number) => void
): Promise<string> {
  const result = await uploadFileToCloudinary({
    file,
    folder,
    resourceType: 'image',
    onProgress,
  });
  return result.secure_url;
}

/**
 * Direct alias for backward-compatibility with existing platform code.
 */
export const uploadFileDirectToCloudinary = uploadFileToCloudinary;

/**
 * Concurrently uploads multiple files with overall progress aggregation.
 */
export async function uploadFilesToCloudinary(
  items: Array<{
    file: File | Blob;
    folder?: string;
    resourceType?: CloudinaryResourceType;
    publicId?: string;
  }>,
  onTotalProgress?: (percentage: number) => void
): Promise<CloudinaryUploadResult[]> {
  if (!items || items.length === 0) return [];

  const total = items.length;
  const progressMap = new Array<number>(total).fill(0);

  const updateProgress = (index: number, progress: number) => {
    progressMap[index] = progress;
    if (onTotalProgress) {
      const sum = progressMap.reduce((acc, curr) => acc + curr, 0);
      onTotalProgress(Math.round(sum / total));
    }
  };

  const uploadPromises = items.map((item, index) =>
    uploadFileToCloudinary({
      file: item.file,
      folder: item.folder,
      resourceType: item.resourceType,
      publicId: item.publicId,
      onProgress: (p) => updateProgress(index, p),
    })
  );

  return Promise.all(uploadPromises);
}

/**
 * Formats any raw Cloudinary source URL to HTTPS.
 */
const DEFAULT_CLOUDINARY_TRANSFORMS = 'f_auto,q_auto';

function injectCloudinaryTransforms(url: string, transforms: string = DEFAULT_CLOUDINARY_TRANSFORMS): string {
  const uploadMarker = '/upload/';
  const uploadIdx = url.indexOf(uploadMarker);
  if (uploadIdx === -1) {
    return url;
  }

  const prefix = url.slice(0, uploadIdx + uploadMarker.length);
  const rest = url.slice(uploadIdx + uploadMarker.length);
  if (!rest) {
    return url;
  }

  const firstSegment = rest.split('/')[0] || '';
  const hasExistingTransforms = /^(?:[a-z]{1,3}_|t_)/i.test(firstSegment);
  if (hasExistingTransforms) {
    return url;
  }

  return `${prefix}${transforms}/${rest}`;
}

export function formatCloudinaryUrl(source: string): string {
  if (!source) return '';
  let normalized = source;
  if (normalized.startsWith(`http://${CLOUDINARY_HOST}/`)) {
    normalized = normalized.replace(/^http:\/\//i, 'https://');
  } else if (normalized.startsWith(`//${CLOUDINARY_HOST}/`)) {
    normalized = `https:${normalized}`;
  } else if (normalized.startsWith(`${CLOUDINARY_HOST}/`)) {
    normalized = `https://${normalized}`;
  }

  if (normalized.includes(CLOUDINARY_HOST)) {
    return injectCloudinaryTransforms(normalized);
  }

  return normalized;
}

/**
 * Dynamically constructs transformed delivery URL with auto-optimization (f_auto, q_auto).
 */
export function buildCloudinaryUrl(
  publicIdOrUrl: string,
  options?: CloudinaryTransformationOptions
): string {
  if (!publicIdOrUrl) return '';

  const { cloud_name } = resolveCloudinaryConfig();

  // If already a full Cloudinary URL
  if (publicIdOrUrl.includes(CLOUDINARY_HOST)) {
    const httpsUrl = formatCloudinaryUrl(publicIdOrUrl);
    if (!options) {
      return httpsUrl;
    }
    const optsParts: string[] = ['f_auto', 'q_auto'];
    if (options.crop) optsParts.push(`c_${options.crop}`);
    if (options.width) optsParts.push(`w_${options.width}`);
    if (options.height) optsParts.push(`h_${options.height}`);
    if (options.gravity) optsParts.push(`g_${options.gravity}`);
    if (options.quality && options.quality !== 'auto') optsParts.push(`q_${options.quality}`);
    if (options.format && options.format !== 'auto') optsParts.push(`f_${options.format}`);
    if (options.rawTransformations) optsParts.push(options.rawTransformations);
    return injectCloudinaryTransforms(httpsUrl, optsParts.join(','));
  }

  // If external non-Cloudinary URL, return as-is
  if (publicIdOrUrl.startsWith('http://') || publicIdOrUrl.startsWith('https://')) {
    return publicIdOrUrl;
  }

  // Build transformation parts
  const transformations: string[] = ['f_auto', 'q_auto'];

  if (options) {
    if (options.crop) {
      transformations.push(`c_${options.crop}`);
    }
    if (options.width) {
      transformations.push(`w_${options.width}`);
    }
    if (options.height) {
      transformations.push(`h_${options.height}`);
    }
    if (options.gravity) {
      transformations.push(`g_${options.gravity}`);
    }
    if (options.quality && options.quality !== 'auto') {
      transformations.push(`q_${options.quality}`);
    }
    if (options.format && options.format !== 'auto') {
      transformations.push(`f_${options.format}`);
    }
    if (options.rawTransformations) {
      transformations.push(options.rawTransformations);
    }
  }

  const cleanPublicId = publicIdOrUrl.replace(/^\/+/, '');
  const transformString = transformations.join(',');

  return `https://${CLOUDINARY_HOST}/${cloud_name}/image/upload/${transformString}/${cleanPublicId}`;
}

export const cloudinaryService = {
  uploadFileToCloudinary,
  uploadFilesToCloudinary,
  uploadImageToCloudinary,
  uploadFileDirectToCloudinary,
  resolveCloudinaryConfig,
  ensureCloudinaryConfig,
  getCloudinaryConfigStatus,
  formatCloudinaryUrl,
  buildCloudinaryUrl,
  CLOUDINARY_FOLDERS,
  DEFAULT_CLOUDINARY_CLOUD_NAME,
  DEFAULT_CLOUDINARY_UPLOAD_PRESET,
};

export default cloudinaryService;
