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

const rebrandedProductsSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  rebrandedBrandName: z.string().min(2, 'Rebranded brand name is required'),
  sourceBrandName: z.string().min(2, 'Source brand/manufacturer name is required'),
  sourceCategory: z.string().min(1, 'Please select source category'),
  productCategory: z.string().min(2, 'Product category is required'),
  relabelingScope: z.string().min(1, 'Please select relabeling scope'),
  customizationLevel: z.string().min(1, 'Please select customization level'),
  packagingCustomization: z.string().min(1, 'Please select packaging customization level'),
  sourceAgreementType: z.string().min(1, 'Please select source agreement type').optional(),
  authorizationRef: z.string().min(3, 'Authorization reference is required').optional(),
  complianceRequirement: z.string().min(2, 'Compliance requirement details are required').optional(),
  qualityStandard: z.string().min(1, 'Please select quality standard').optional(),
  certificateType: z.string().min(2, 'Certificate type is required').optional(),
  moqUnits: z.number().int().min(1, 'MOQ units must be at least 1').optional(),
  leadTimeDays: z.number().int().min(1, 'Lead time must be at least 1 day').optional(),
  sourceCostPerUnit: z.number().min(0, 'Source cost cannot be negative').optional(),
  rebrandingCostPerUnit: z.number().min(0, 'Rebranding cost cannot be negative').optional(),
  sellingPrice: z.number().min(0.01, 'Selling price must be greater than 0').optional(),
  mrp: z.number().min(0.01, 'MRP must be greater than 0').optional(),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  stockUnits: z.number().int().min(0, 'Stock units cannot be negative').optional(),
  reorderPointUnits: z.number().int().min(0, 'Reorder point cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddRebrandedProductsPageProps {
  editPayload?: any;
}

const sourceCategoryOptions = [
  { value: 'fmcg', label: 'FMCG' },
  { value: 'beauty_personal_care', label: 'Beauty & Personal Care' },
  { value: 'home_living', label: 'Home & Living' },
  { value: 'supplements', label: 'Supplements' },
  { value: 'electronics_accessories', label: 'Electronics Accessories' },
  { value: 'lifestyle_products', label: 'Lifestyle Products' }
];

const relabelingScopeOptions = [
  { value: 'label_only', label: 'Label Only' },
  { value: 'label_plus_packaging', label: 'Label + Packaging' },
  { value: 'full_rebrand', label: 'Full Rebranding' }
];

const customizationLevelOptions = [
  { value: 'minimal', label: 'Minimal Customization' },
  { value: 'moderate', label: 'Moderate Customization' },
  { value: 'high', label: 'High Customization' }
];

const packagingCustomizationOptions = [
  { value: 'standard', label: 'Standard Packaging' },
  { value: 'branded', label: 'Branded Packaging' },
  { value: 'premium', label: 'Premium Packaging' },
  { value: 'eco_friendly', label: 'Eco-friendly Packaging' }
];

const sourceAgreementOptions = [
  { value: 'authorized_reseller', label: 'Authorized Reseller Agreement' },
  { value: 'private_relabel_agreement', label: 'Private Relabel Agreement' },
  { value: 'exclusive_distribution', label: 'Exclusive Distribution Agreement' },
  { value: 'non_exclusive_supply', label: 'Non-exclusive Supply Agreement' }
];

const qualityStandardOptions = [
  { value: 'iso_9001', label: 'ISO 9001' },
  { value: 'gmp', label: 'GMP' },
  { value: 'fssai', label: 'FSSAI' },
  { value: 'internal_qc', label: 'Internal QC Standard' }
];

const AddRebrandedProductsPage: React.FC<AddRebrandedProductsPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(rebrandedProductsSchema),
    defaultValues: {
      sourceCategory: '',
      relabelingScope: '',
      customizationLevel: '',
      packagingCustomization: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'private_label',
        sellerSubType: 'rebranded_products',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Rebranded Product Payload:', payload);
      toast.success('Rebranded product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add rebranded product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Rebranded Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Private Label • Subcategory: Rebranded Products Seller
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
        <h2 className="text-lg font-semibold text-gray-900">Rebranding Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormInput label="Rebranded Brand Name *" {...register('rebrandedBrandName')} error={errors.rebrandedBrandName?.message} />
          <FormInput label="Source Brand / Manufacturer *" {...register('sourceBrandName')} error={errors.sourceBrandName?.message} />
          <FormSelect label="Source Category *" options={sourceCategoryOptions} {...register('sourceCategory')} error={errors.sourceCategory?.message} />
          <FormInput label="Product Category *" {...register('productCategory')} error={errors.productCategory?.message} />
          <FormSelect label="Relabeling Scope *" options={relabelingScopeOptions} {...register('relabelingScope')} error={errors.relabelingScope?.message} />
          <FormSelect label="Customization Level *" options={customizationLevelOptions} {...register('customizationLevel')} error={errors.customizationLevel?.message} />
          <FormSelect label="Packaging Customization *" options={packagingCustomizationOptions} {...register('packagingCustomization')} error={errors.packagingCustomization?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture full rebranding details: source-to-shelf process, authorization boundaries, packaging customization rules, quality checks, and positioning strategy..."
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

export default AddRebrandedProductsPage;
