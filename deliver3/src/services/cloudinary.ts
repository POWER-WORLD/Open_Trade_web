type CloudinaryUploadResult = {
  secureUrl: string;
  publicId?: string | null;
  resourceType?: string | null;
  format?: string | null;
  bytes?: number | null;
};

type CloudinaryUploadOptions = {
  file: File;
  folder?: string;
  resourceType?: "image" | "raw" | "video" | "auto";
};

function getCloudinaryConfig() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const unsignedPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UNSIGNED_PRESET;

  if (!cloudName || !unsignedPreset) {
    throw new Error("Cloudinary is not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UNSIGNED_PRESET in env.");
  }

  return { cloudName, unsignedPreset };
}

function buildCloudinaryUploadUrl(cloudName: string, resourceType: string) {
  return `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
}

export async function uploadFileToCloudinary({ file, folder, resourceType = "auto" }: CloudinaryUploadOptions): Promise<CloudinaryUploadResult> {
  const { cloudName, unsignedPreset } = getCloudinaryConfig();
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", unsignedPreset);

  if (folder) {
    form.append("folder", folder);
  }

  const res = await fetch(buildCloudinaryUploadUrl(cloudName, resourceType), {
    method: "POST",
    body: form
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Cloudinary upload failed: ${res.status} ${text}`);
  }

  const json = (await res.json()) as {
    secure_url?: string;
    public_id?: string;
    resource_type?: string;
    format?: string;
    bytes?: number;
  };

  if (!json.secure_url) {
    throw new Error("Cloudinary upload response was invalid.");
  }

  return {
    secureUrl: json.secure_url,
    publicId: json.public_id ?? null,
    resourceType: json.resource_type ?? resourceType,
    format: json.format ?? null,
    bytes: json.bytes ?? null
  };
}

export async function uploadImageToCloudinary(file: File): Promise<string> {
  const result = await uploadFileToCloudinary({ file, resourceType: "image" });
  return result.secureUrl;
}
