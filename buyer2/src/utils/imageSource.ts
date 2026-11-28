import { buildCloudinaryUrl, formatCloudinaryUrl } from "@/services/cloudinary";

const DATA_URI_PREFIX = "data:image/jpeg;base64,";

const BASE64_PAYLOAD_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
const DATA_PREFIX_PATTERN = /^data:image\/[A-Za-z0-9.+-]+;base64,?$/i;

function isBase64Payload(value: string): boolean {
  if (value.length < 100) return false;
  if (value.startsWith("http://") || value.startsWith("https://") || value.startsWith("/") || value.includes(" ")) {
    return false;
  }
  const sample = value.length > 300 ? `${value.slice(0, 150)}${value.slice(-20)}` : value;
  return BASE64_PAYLOAD_PATTERN.test(sample);
}

function extractImageSource(value: unknown): string {
  if (typeof value === "string") {
    const source = value.trim();

    if (!source) {
      return "";
    }

    if (source.startsWith("{")) {
      try {
        return extractImageSource(JSON.parse(source));
      } catch {
        return source;
      }
    }

    return source;
  }

  if (!value || typeof value !== "object") {
    return "";
  }

  const record = value as Record<string, unknown>;
  const candidateKeys = ["secure_url", "url", "src", "image", "imageUrl", "image_url"];

  for (const key of candidateKeys) {
    const candidate = record[key];
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }

  return "";
}

export function resolveImageSource(value: unknown): string {
  const source = formatCloudinaryUrl(extractImageSource(value));

  if (!source) {
    return "";
  }

  if (source.startsWith("data:image/") || source.startsWith("http://") || source.startsWith("https://") || source.startsWith("/")) {
    return source;
  }

  if (isBase64Payload(source)) {
    return `${DATA_URI_PREFIX}${source}`;
  }

  return source;
}

export function resolveImageList(values: unknown[] | undefined | null): string[] {
  if (!Array.isArray(values) || values.length === 0) {
    return [];
  }

  const imageList: string[] = [];
  let dataPrefix = DATA_URI_PREFIX;

  for (const item of values) {
    const source = formatCloudinaryUrl(extractImageSource(item));

    if (!source) {
      continue;
    }

    if (DATA_PREFIX_PATTERN.test(source)) {
      dataPrefix = source.endsWith(",") ? source : `${source},`;
      continue;
    }

    if (source.startsWith("data:image/") || source.startsWith("http://") || source.startsWith("https://") || source.startsWith("/")) {
      imageList.push(source);
      continue;
    }

    if (isBase64Payload(source)) {
      imageList.push(`${dataPrefix}${source}`);
      continue;
    }

    imageList.push(source);
  }

  return Array.from(new Set(imageList));
}

export function shouldUnoptimizeImage(src: unknown): boolean {
  if (typeof src !== "string") {
    return false;
  }

  const trimmed = src.trim();
  if (!trimmed) {
    return false;
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("data:") ||
    lower.startsWith("blob:") ||
    lower.split("?")[0]?.endsWith(".svg")
  ) {
    return true;
  }

  if (trimmed.startsWith("/")) {
    return false;
  }

  if (lower.startsWith("https://res.cloudinary.com/") || lower.startsWith("http://res.cloudinary.com/")) {
    return false;
  }

  return true;
}

export const normalizeImageSource = resolveImageSource;
export const normalizeImageList = resolveImageList;

export { formatCloudinaryUrl, buildCloudinaryUrl };
