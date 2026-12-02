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
  format?: string | null;
  bytes?: number | null;
  width?: number | null;
  height?: number | null;
  created_at?: string;

  // Backward-compatibility aliases
  secureUrl: string;
  publicId: string | null;
  resourceType: string | null;

  // Index signature for arbitrary metadata
  [key: string]: unknown;
}

export interface CloudinaryConfig {
  cloud_name: string;
  upload_preset: string;
  // Compatibility aliases
  cloudName: string;
  uploadPreset: string;
  unsignedPreset: string;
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
    unsignedPreset: upload_preset,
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

          const public_id = payload.public_id ?? null;
          const resolved_resource_type =
            payload.resource_type ?? (resourceType === 'auto' ? 'image' : resourceType);

          resolve({
            secure_url: payload.secure_url,
            public_id: public_id ?? '',
            resource_type: resolved_resource_type,
            format: payload.format ?? null,
            bytes: payload.bytes ?? null,
            width: payload.width ?? null,
            height: payload.height ?? null,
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
          const public_id = payload.public_id ?? null;
          const resolved_resource_type =
            payload.resource_type ?? (resourceType === 'auto' ? 'image' : resourceType);
          resolve({
            secure_url: payload.secure_url,
            public_id: public_id ?? '',
            resource_type: resolved_resource_type,
            format: payload.format ?? null,
            bytes: payload.bytes ?? null,
            width: payload.width ?? null,
            height: payload.height ?? null,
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
export function formatCloudinaryUrl(source: string): string {
  if (!source) return '';
  if (source.startsWith(`http://${CLOUDINARY_HOST}/`)) {
    return source.replace(/^http:\/\//i, 'https://');
  }
  if (source.startsWith(`//${CLOUDINARY_HOST}/`)) {
    return `https:${source}`;
  }
  if (source.startsWith(`${CLOUDINARY_HOST}/`)) {
    return `https://${source}`;
  }
  return source;
}

function buildTransformationSegments(options?: CloudinaryTransformationOptions): string[] {
  const transformations: string[] = [];

  if (options) {
    if (options.width) transformations.push(`w_${options.width}`);
    if (options.height) transformations.push(`h_${options.height}`);
    if (options.crop) transformations.push(`c_${options.crop}`);
    if (options.gravity) transformations.push(`g_${options.gravity}`);
    if (options.rawTransformations) transformations.push(options.rawTransformations);
  }

  transformations.push(options?.format && options.format !== 'auto' ? `f_${options.format}` : 'f_auto');
  transformations.push(options?.quality && options.quality !== 'auto' ? `q_${options.quality}` : 'q_auto');

  return transformations;
}

/**
 * Dynamically constructs transformed delivery URL with auto-optimization (f_auto, q_auto).
 * Injects transformations into existing Cloudinary upload URLs when options are supplied.
 */
export function buildCloudinaryUrl(
  publicIdOrUrl: string,
  options?: CloudinaryTransformationOptions
): string {
  if (!publicIdOrUrl) return '';

  const trimmed = publicIdOrUrl.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:') || trimmed.startsWith('/')) {
    return trimmed;
  }

  const transformString = buildTransformationSegments(options).join(',');

  if (trimmed.includes(CLOUDINARY_HOST)) {
    const httpsUrl = formatCloudinaryUrl(trimmed);
    const uploadMarker = '/image/upload/';
    const markerIndex = httpsUrl.indexOf(uploadMarker);
    if (markerIndex !== -1 && options) {
      const prefix = httpsUrl.slice(0, markerIndex + uploadMarker.length);
      const rest = httpsUrl.slice(markerIndex + uploadMarker.length);
      if (/^(v\d+\/|[^/]+\.(?:png|jpe?g|webp|gif|avif|svg))/i.test(rest) || !rest.includes('f_auto')) {
        return `${prefix}${transformString}/${rest}`;
      }
    }
    return httpsUrl;
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  const { cloud_name } = resolveCloudinaryConfig();
  const cleanPublicId = trimmed.replace(/^\/+/, '');

  return `https://${CLOUDINARY_HOST}/${cloud_name}/image/upload/${transformString}/${cleanPublicId}`;
}

const cloudinaryService = {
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

