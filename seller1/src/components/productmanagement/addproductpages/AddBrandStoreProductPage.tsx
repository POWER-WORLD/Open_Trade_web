'use client';

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { ProductImagesField } from '@/components/ui/product-images-field';
import { useProductImages } from '@/hooks/useProductImages';

const { useForm } = require('react-hook-form');

const ButtonAny: any = Button as any;
const RichTextEditorAny: any = RichTextEditor as any;

const brandStoreProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  brandName: z.string().min(2, 'Brand name is required'),
  productCategory: z.string().min(1, 'Please select product category'),
  collectionSeries: z.string().min(2, 'Collection/series is required'),
  authorizedSellerCode: z.string().min(3, 'Authorized seller code is required'),
  authenticityDocumentType: z.string().min(1, 'Please select authenticity document type'),
  warrantyType: z.string().min(1, 'Please select warranty type'),
  warrantyMonths: z.number().int().min(0, 'Warranty months cannot be negative'),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required'),
  launchSeason: z.string().min(1, 'Please select launch season'),
  packagingStandard: z.string().min(1, 'Please select packaging standard'),
  replacementPolicyDays: z.number().int().min(0, 'Replacement days cannot be negative'),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

interface AddBrandStoreProductPageProps {
  editPayload?: any;
}

const productCategoryOptions = [
  { value: 'fashion', label: 'Fashion' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'beauty', label: 'Beauty' },
  { value: 'home', label: 'Home' },
  { value: 'sports', label: 'Sports' },
  { value: 'lifestyle', label: 'Lifestyle' }
];

const authenticityDocumentOptions = [
  { value: 'brand_authorization_letter', label: 'Brand Authorization Letter' },
  { value: 'distributor_invoice', label: 'Distributor Invoice' },
  { value: 'official_purchase_invoice', label: 'Official Purchase Invoice' },
  { value: 'certificate_of_authenticity', label: 'Certificate of Authenticity' }
];

const warrantyTypeOptions = [
  { value: 'manufacturer', label: 'Manufacturer Warranty' },
  { value: 'authorized_seller', label: 'Authorized Seller Warranty' },
  { value: 'no_warranty', label: 'No Warranty' }
];

const launchSeasonOptions = [
  { value: 'spring_summer', label: 'Spring/Summer' },
  { value: 'autumn_winter', label: 'Autumn/Winter' },
  { value: 'all_season', label: 'All Season' },
  { value: 'limited_drop', label: 'Limited Drop' }
];

const packagingStandardOptions = [
  { value: 'brand_standard', label: 'Brand Standard Packaging' },
  { value: 'premium_box', label: 'Premium Box Packaging' },
  { value: 'tamper_proof', label: 'Tamper-proof Packaging' },
  { value: 'gift_ready', label: 'Gift-ready Packaging' }
];

const AddBrandStoreProductPage: React.FC<AddBrandStoreProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(brandStoreProductSchema),
    defaultValues: {
      productCategory: '',
      authenticityDocumentType: '',
      warrantyType: '',
      warrantyMonths: 12,
      launchSeason: '',
      packagingStandard: '',
      replacementPolicyDays: 7,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'business_seller',
        sellerSubType: 'brand_store',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Brand Store Product Payload:', payload);
      toast.success('Brand store product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add product');
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalid = () => {
    toast.error('Please fill all required fields correctly');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="max-w-7xl mx-auto py-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Add Authorized Brand Store Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Business Seller • Subcategory: Authorized Brand Store
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Product'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Brand Product Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormInput label="Brand Name *" {...register('brandName')} error={errors.brandName?.message} />
          <FormSelect label="Product Category *" options={productCategoryOptions} {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Collection / Series *" {...register('collectionSeries')} error={errors.collectionSeries?.message} />
          <FormInput label="Authorized Seller Code *" {...register('authorizedSellerCode')} error={errors.authorizedSellerCode?.message} />
          <FormInput label="Barcode / GTIN *" {...register('barcodeGtin')} error={errors.barcodeGtin?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Authorization & Policy</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormSelect label="Authenticity Document *" options={authenticityDocumentOptions} {...register('authenticityDocumentType')} error={errors.authenticityDocumentType?.message} />
          <FormSelect label="Warranty Type *" options={warrantyTypeOptions} {...register('warrantyType')} error={errors.warrantyType?.message} />
          <FormInput type="number" label="Warranty (Months) *" {...register('warrantyMonths', { valueAsNumber: true })} error={errors.warrantyMonths?.message} />
          <FormSelect label="Launch Season *" options={launchSeasonOptions} {...register('launchSeason')} error={errors.launchSeason?.message} />
          <FormSelect label="Packaging Standard *" options={packagingStandardOptions} {...register('packagingStandard')} error={errors.packagingStandard?.message} />
          <FormInput type="number" label="Replacement Policy (Days) *" {...register('replacementPolicyDays', { valueAsNumber: true })} error={errors.replacementPolicyDays?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe brand authenticity, product highlights, warranty terms, and customer value..."
        />
        {errors.description && <p className="mt-1.5 text-sm text-red-600">{errors.description.message}</p>}
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Product Images</h2>
        <ProductImagesField value={images} onChange={handleImagesChange} />
      </div>

      {isDirty && (
        <div className="fixed bottom-6 right-6 bg-white border border-yellow-200 shadow-lg rounded-lg p-3">
          <p className="text-sm text-gray-700">You have unsaved changes</p>
        </div>
      )}
    </form>
  );
};

export default AddBrandStoreProductPage;
