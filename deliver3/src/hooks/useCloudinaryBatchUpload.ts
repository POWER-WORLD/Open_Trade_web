import { useCallback, useEffect, useRef, useState } from "react";

import { uploadFileToCloudinary } from "@/services/cloudinary";

export function useCloudinaryBatchUpload() {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  const uploadFiles = useCallback(async (files: File[]): Promise<string[]> => {
    if (files.length === 0) {
      return [];
    }

    setUploadError(null);
    setUploading(true);

    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      const results = await Promise.allSettled(
        files.map((file) =>
          uploadFileToCloudinary({
            file,
            resourceType: "image",
            signal: controller.signal,
          })
        )
      );

      if (controller.signal.aborted) {
        return [];
      }

      const uploadedUrls: string[] = [];
      let failedCount = 0;

      for (const result of results) {
        if (result.status === "fulfilled") {
          uploadedUrls.push(result.value.secure_url);
        } else {
          failedCount += 1;
        }
      }

      if (failedCount > 0) {
        setUploadError(`${failedCount} image upload(s) failed. Please retry.`);
      }

      return uploadedUrls;
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setUploadError(error instanceof Error ? error.message : "Failed to upload media.");
      }
      return [];
    } finally {
      if (!controller.signal.aborted) {
        setUploading(false);
      }
    }
  }, []);

  return {
    uploading,
    uploadError,
    setUploadError,
    uploadFiles,
  };
}
