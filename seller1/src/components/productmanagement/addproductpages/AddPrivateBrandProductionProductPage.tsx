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

const privateBrandProductionSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  privateBrandName: z.string().min(2, 'Private brand name is required'),
  productCategory: z.string().min(1, 'Please select product category'),
  brandPositioning: z.string().min(2, 'Brand positioning is required'),
  targetAudience: z.string().min(2, 'Target audience is required'),
  variantName: z.string().min(2, 'Variant name is required'),
  formulaOwnership: z.string().min(1, 'Please select formula ownership').optional(),
  exclusivityLevel: z.string().min(1, 'Please select exclusivity level').optional(),
  packagingOwnership: z.string().min(1, 'Please select packaging ownership').optional(),
  labelLanguage: z.string().min(2, 'Label language details are required').optional(),
  complianceStandard: z.string().min(1, 'Please select compliance standard').optional(),
  qualityStandard: z.string().min(1, 'Please select quality standard').optional(),
  sampleAvailable: z.string().min(1, 'Please select sample availability').optional(),
  developmentLeadTimeDays: z.number().int().min(1, 'Development lead time must be at least 1 day'),
  productionLeadTimeDays: z.number().int().min(1, 'Production lead time must be at least 1 day'),
  minOrderQty: z.number().int().min(1, 'MOQ must be at least 1'),
  monthlyCapacity: z.number().int().min(1, 'Monthly capacity must be at least 1'),
  batchNumber: z.string().min(3, 'Batch number is required').optional(),
  shelfLifeMonths: z.number().int().min(0, 'Shelf life cannot be negative').optional(),
  exFactoryPrice: z.number().min(0, 'Ex-factory price cannot be negative'),
  quotedUnitPrice: z.number().min(0.01, 'Quoted unit price must be greater than 0'),
  brandingSetupCost: z.number().min(0, 'Branding setup cost cannot be negative'),
  stock: z.number().int().min(0, 'Stock cannot be negative'),
  description: z.string().min(20, 'Description must be at least 20 characters')
}).refine((data) => data.quotedUnitPrice >= data.exFactoryPrice, {
  path: ['quotedUnitPrice'],
  message: 'Quoted unit price should be greater than or equal to ex-factory price'
});

interface AddPrivateBrandProductionProductPageProps {
  editPayload?: any;
}

const productCategoryOptions = [
  { value: 'cosmetics', label: 'Cosmetics' },
  { value: 'nutraceuticals', label: 'Nutraceuticals' },
  { value: 'personal_care', label: 'Personal Care' },
  { value: 'home_care', label: 'Home Care' },
  { value: 'food_beverage', label: 'Food & Beverage' },
  { value: 'lifestyle_goods', label: 'Lifestyle Goods' }
];

const formulaOwnershipOptions = [
  { value: 'manufacturer_owned', label: 'Manufacturer Owned Formula' },
  { value: 'client_owned', label: 'Client Owned Formula' },
  { value: 'co_developed', label: 'Co-developed Formula' }
];

const exclusivityLevelOptions = [
  { value: 'non_exclusive', label: 'Non-exclusive' },
  { value: 'category_exclusive', label: 'Category Exclusive' },
  { value: 'territory_exclusive', label: 'Territory Exclusive' },
  { value: 'fully_exclusive', label: 'Fully Exclusive' }
];

const packagingOwnershipOptions = [
  { value: 'manufacturer_packaging', label: 'Manufacturer Packaging' },
  { value: 'client_packaging', label: 'Client Packaging' },
  { value: 'co_branded_packaging', label: 'Co-branded Packaging' }
];

const complianceStandardOptions = [
  { value: 'fssai', label: 'FSSAI' },
  { value: 'gmp', label: 'GMP' },
  { value: 'iso_9001', label: 'ISO 9001' },
  { value: 'ce', label: 'CE' },
  { value: 'custom_regulatory', label: 'Custom Regulatory Requirement' }
];

const qualityStandardOptions = [
  { value: 'premium', label: 'Premium Quality' },
  { value: 'export_grade', label: 'Export Grade' },
  { value: 'mass_market', label: 'Mass Market Standard' },
  { value: 'custom_quality_protocol', label: 'Custom Quality Protocol' }
];

const sampleAvailableOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'on_request', label: 'On Request' },
  { value: 'no', label: 'No' }
];

const AddPrivateBrandProductionProductPage: React.FC<AddPrivateBrandProductionProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(privateBrandProductionSchema),
    defaultValues: {
      productCategory: '',
      developmentLeadTimeDays: 10,
      productionLeadTimeDays: 25,
      minOrderQty: 500,
      monthlyCapacity: 20000,
      exFactoryPrice: 0,
      quotedUnitPrice: 0,
      brandingSetupCost: 0,
      stock: 0,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);
    try {
      const payload = {
        sellerType: 'manufacturer',
        sellerSubType: 'private_brand_production',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Private Brand Production Payload:', payload);
      toast.success('Private brand production product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add private brand product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Private Brand Production Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Manufacturer • Subcategory: Private Brand Production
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
        <h2 className="text-lg font-semibold text-gray-900">Brand Strategy & Product Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormInput label="Private Brand Name *" {...register('privateBrandName')} error={errors.privateBrandName?.message} />
          <FormSelect label="Product Category *" options={productCategoryOptions} {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Brand Positioning *" placeholder="e.g. Premium clean beauty" {...register('brandPositioning')} error={errors.brandPositioning?.message} />
          <FormInput label="Target Audience *" placeholder="e.g. Urban millennials" {...register('targetAudience')} error={errors.targetAudience?.message} />
          <FormInput label="Variant Name *" placeholder="e.g. Vitamin C 10%" {...register('variantName')} error={errors.variantName?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Capacity & Commercial Terms</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <FormInput type="number" label="Development Lead Time (Days) *" {...register('developmentLeadTimeDays', { valueAsNumber: true })} error={errors.developmentLeadTimeDays?.message} />
          <FormInput type="number" label="Production Lead Time (Days) *" {...register('productionLeadTimeDays', { valueAsNumber: true })} error={errors.productionLeadTimeDays?.message} />
          <FormInput type="number" label="Minimum Order Qty *" {...register('minOrderQty', { valueAsNumber: true })} error={errors.minOrderQty?.message} />
          <FormInput type="number" label="Monthly Capacity *" {...register('monthlyCapacity', { valueAsNumber: true })} error={errors.monthlyCapacity?.message} />
          <FormInput type="number" step="0.01" label="Ex-factory Price" {...register('exFactoryPrice', { valueAsNumber: true })} error={errors.exFactoryPrice?.message} />
          <FormInput type="number" step="0.01" label="Quoted Unit Price *" {...register('quotedUnitPrice', { valueAsNumber: true })} error={errors.quotedUnitPrice?.message} />
          <FormInput type="number" step="0.01" label="Branding Setup Cost" {...register('brandingSetupCost', { valueAsNumber: true })} error={errors.brandingSetupCost?.message} />
          <FormInput type="number" label="Available Stock" {...register('stock', { valueAsNumber: true })} error={errors.stock?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture full private-brand plan: brand narrative, formula notes, quality checks, compliance scope, capacity commitments, and delivery expectations..."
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

export default AddPrivateBrandProductionProductPage;
