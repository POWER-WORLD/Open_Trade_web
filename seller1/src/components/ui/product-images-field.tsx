"use client";
import React from 'react';
import type { FC } from 'react';
import { FileUploadField } from '@/components/ui/file-upload-field';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export interface ProductImagesFieldProps {
  label?: string;
  value?: string[];
  onChange?: (value: string[]) => void;
  error?: string;
  helperText?: string;
  uploadFolder?: string;
  maxBytes?: number;
  className?: string;
}

export const ProductImagesField: FC<ProductImagesFieldProps> = ({
  label = 'Product Images',
  value = [],
  onChange,
  error,
  helperText,
  uploadFolder,
  maxBytes = MAX_IMAGE_BYTES,
  className,
}) => {
  const fallbackFolder = /service/i.test(label) ? 'openedtrade/services' : 'openedtrade/products';

  return (
    <FileUploadField
      variant="grid"
      label={label}
      helperText={helperText || 'Upload images (under 5MB each).'}
      buttonLabel="Add Images"
      accept="image/*"
      multiple
      maxBytes={maxBytes}
      uploadFolder={uploadFolder || fallbackFolder}
      value={value}
      onChange={(nextValue) => onChange?.(Array.isArray(nextValue) ? nextValue : [])}
      error={error}
      className={className}
    />
  );
};

export default ProductImagesField;
