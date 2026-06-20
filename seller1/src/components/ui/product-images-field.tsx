"use client";
import React from 'react';
import type { FC } from 'react';
import { FileUploadField } from '@/components/ui/file-upload-field';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const ProductImagesField: FC<{
  label?: string;
  value?: any[];
  onChange?: (v: any) => void;
  error?: any;
  helperText?: string;
  uploadFolder?: string;
  maxBytes?: number;
  className?: string;
}> = ({
  label = 'Product Images',
  value = [],
  onChange,
  error,
  helperText,
  uploadFolder,
  maxBytes = MAX_IMAGE_BYTES,
  className
}) => {
  const fallbackFolder = /service/i.test(label) ? 'openedtrade/services' : 'openedtrade/products';

  return (
    <FileUploadField
      {...({
        variant: 'grid',
        label,
        helperText: helperText || 'Upload images (under 5MB each).',
        buttonLabel: 'Add Images',
        accept: 'image/*',
        multiple: true,
        maxBytes,
        uploadFolder: uploadFolder || fallbackFolder,
        value,
        onChange,
        error,
        className,
      } as any)}
    />
  );
};

export default ProductImagesField;
