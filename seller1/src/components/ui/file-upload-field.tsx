'use client';

import React, { useId, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { buildCloudinaryUrl } from '@/services/cloudinary';
import { uploadFileDirectToCloudinary } from '@/services/cloudinaryUpload';

type UploadResourceType = 'image' | 'video' | 'raw' | 'auto';
type FileUploadVariant = 'input' | 'grid';

interface UploadResult {
  secureUrl?: string;
  [key: string]: unknown;
}

export interface FileUploadFieldProps {
  id?: string;
  label?: string;
  helperText?: string;
  accept?: string;
  multiple?: boolean;
  minBytes?: number;
  maxBytes?: number;
  disabled?: boolean;
  value?: string | string[] | null;
  onFilesSelected?: (files: FileList | File[]) => void;
  onChange?: (value: string | string[] | null) => void;
  onFileChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onUploadComplete?: (result: { files: File[]; urls: string[] }) => void;
  onError?: (message: string) => void;
  error?: string;
  showError?: boolean;
  uploadFolder?: string;
  uploadResourceType?: UploadResourceType;
  showUploadProgress?: boolean;
  variant?: FileUploadVariant;
  buttonLabel?: string;
  selectedName?: string;
  onRemove?: () => void;
  removeLabel?: string;
  previewUrl?: string;
  previewAlt?: string;
  previewClassName?: string;
  inputClassName?: string;
  className?: string;
}

const isAcceptedFile = (file: File, accept?: string): boolean => {
  if (!accept) return true;
  const acceptList = accept.split(',').map((item) => item.trim()).filter(Boolean);
  return acceptList.some((rule) => {
    if (rule === '*/*') return true;
    if (rule.endsWith('/*')) {
      const prefix = rule.replace('/*', '/');
      return file.type.startsWith(prefix);
    }
    return file.type === rule;
  });
};

const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  return `${Math.round(bytes / 1024)} KB`;
};

export const FileUploadField: React.FC<FileUploadFieldProps> = ({
  id,
  label,
  helperText,
  accept,
  multiple = false,
  minBytes,
  maxBytes,
  disabled = false,
  value,
  onChange,
  onFileChange,
  onUploadComplete,
  onError,
  error,
  showError = true,
  uploadFolder,
  uploadResourceType = 'image',
  showUploadProgress = true,
  variant = 'input',
  buttonLabel = 'Upload',
  selectedName,
  onRemove,
  removeLabel = 'Remove',
  previewUrl,
  previewAlt = 'Preview',
  previewClassName,
  inputClassName,
  className,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const generatedId = useId();
  const inputId = id || generatedId;
  const [localError, setLocalError] = useState('');
  const [localSelectedName, setLocalSelectedName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingLabel, setUploadingLabel] = useState('');
  const currentValues = multiple ? (Array.isArray(value) ? value : []) : value;

  const handlePickClick = () => {
    inputRef.current?.click();
  };

  const handleRemoveItem = (index: number) => {
    if (!multiple || !onChange) return;
    const next = (currentValues as string[]).filter((_, itemIndex) => itemIndex !== index);
    onChange(next);
  };

  const handleInputChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (onFileChange) {
      onFileChange(event);
      return;
    }

    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    setLocalError('');

    const accepted: File[] = [];
    const rejected: string[] = [];

    files.forEach((file) => {
      if (!isAcceptedFile(file, accept)) {
        rejected.push(`${file.name} has an unsupported file type`);
        return;
      }

      if (minBytes !== undefined && file.size < minBytes) {
        rejected.push(`${file.name} must be at least ${formatBytes(minBytes)}`);
        return;
      }

      if (maxBytes !== undefined && file.size > maxBytes) {
        rejected.push(`${file.name} must be under ${formatBytes(maxBytes)}`);
        return;
      }

      accepted.push(file);
    });

    if (rejected.length) {
      const message = rejected.join('\n');
      setLocalError(message);
      if (onError) onError(message);
    }

    if (!accepted.length) {
      event.target.value = '';
      return;
    }

    try {
      setIsUploading(true);
      const uploadedUrls: string[] = [];

      for (const file of accepted) {
        setUploadingLabel(file.name);
        setUploadProgress(0);

        const uploaded = (await uploadFileDirectToCloudinary({
          file,
          folder: uploadFolder,
          resourceType: uploadResourceType,
          onProgress: setUploadProgress,
        })) as UploadResult;

        if (uploaded?.secureUrl) {
          uploadedUrls.push(uploaded.secureUrl);
        }
      }

      if (multiple) {
        const next = Array.isArray(currentValues) ? [...currentValues, ...uploadedUrls] : uploadedUrls;
        onChange?.(next);
      } else {
        onChange?.(uploadedUrls[0] || null);
      }

      setLocalSelectedName(accepted.length === 1 ? accepted[0].name : `${accepted.length} files`);
      onUploadComplete?.({ files: accepted, urls: uploadedUrls });
    } catch (err) {
      const message = (err as Error)?.message || 'Failed to read file(s)';
      setLocalError(message);
      if (onError) onError(message);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      setUploadingLabel('');
    }

    event.target.value = '';
  };

  const resolvedSelectedName = selectedName || localSelectedName;
  const resolvedError = showError ? error || localError : '';

  if (variant === 'grid') {
    const images = Array.isArray(currentValues) ? (currentValues as string[]) : [];

    return (
      <div className={cn('space-y-3', className)}>
        <div className="flex items-start justify-between gap-3">
          <div>
            {label && (
              <label htmlFor={inputId} className="block text-sm font-medium text-foreground">
                {label}
              </label>
            )}
            {helperText && <p className="text-xs text-muted-foreground">{helperText}</p>}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePickClick}
            disabled={disabled || isUploading}
          >
            <Upload size={16} className="mr-2" aria-hidden="true" />
            {buttonLabel}
          </Button>
        </div>

        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={handleInputChange}
          disabled={disabled || isUploading}
        />

        {resolvedError && (
          <p className="whitespace-pre-line text-xs text-destructive" role="alert">
            {resolvedError}
          </p>
        )}
        {isUploading && showUploadProgress && (
          <div className="space-y-1">
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Uploading {uploadingLabel || 'image'}... {uploadProgress}%
            </p>
          </div>
        )}

        {images.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {images.map((item, index) => {
              const preview = String(item || '');
              return (
                <div
                  key={`${preview}-${index}`}
                  className="relative rounded-lg border border-border bg-card p-2"
                >
                  {preview ? (
                    <img
                      src={buildCloudinaryUrl(preview, { width: 256 })}
                      alt={`Upload ${index + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="h-24 w-full rounded-md object-cover"
                    />
                  ) : (
                    <div className="flex h-24 w-full items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">
                      File {index + 1}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(index)}
                    aria-label={`Remove upload ${index + 1}`}
                    className="absolute -right-2 -top-2 rounded-full border border-border bg-card p-1 text-muted-foreground shadow-sm transition-colors hover:text-destructive"
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        autoComplete="off"
        onChange={handleInputChange}
        disabled={disabled || isUploading}
        aria-invalid={Boolean(resolvedError)}
        className={cn(
          'w-full rounded-lg border border-input bg-card px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring',
          inputClassName
        )}
      />
      {helperText && <p className="mt-1 text-xs text-muted-foreground">{helperText}</p>}
      {resolvedSelectedName && (
        <p className="mt-1 text-xs text-muted-foreground">Selected: {resolvedSelectedName}</p>
      )}
      {isUploading && showUploadProgress && (
        <div className="mt-2 space-y-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all duration-150"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Uploading {uploadingLabel || 'file'}... {uploadProgress}%
          </p>
        </div>
      )}
      {resolvedError && (
        <p className="mt-1 whitespace-pre-line text-xs text-destructive" role="alert">
          {resolvedError}
        </p>
      )}
      {onRemove && (
        <div className="mt-2">
          <Button type="button" variant="outline" onClick={onRemove} disabled={disabled || isUploading}>
            {removeLabel}
          </Button>
        </div>
      )}
      {previewUrl && (
        <img
          src={buildCloudinaryUrl(previewUrl, { width: 128, height: 128, crop: 'fill' })}
          alt={previewAlt}
          width={64}
          height={64}
          loading="lazy"
          decoding="async"
          className={cn(
            'mt-2 h-16 w-16 rounded border border-border object-cover',
            previewClassName
          )}
        />
      )}
    </div>
  );
};

export default FileUploadField;
