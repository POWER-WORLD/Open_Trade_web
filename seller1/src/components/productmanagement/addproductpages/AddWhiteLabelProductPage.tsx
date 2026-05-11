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

const whiteLabelProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  productCategory: z.string().min(1, 'Please select product category'),
  formulationType: z.string().min(1, 'Please select formulation/spec type'),
  targetMarket: z.string().min(2, 'Target market is required'),
  customizationLevel: z.string().min(1, 'Please select customization level'),
  privateLabelSupport: z.string().min(1, 'Please select private label support type'),
  brandingOptions: z.string().min(3, 'Branding options are required').optional(),
  packagingOptions: z.string().min(1, 'Please select packaging option').optional(),
  labelCompliance: z.string().min(2, 'Label compliance details are required').optional(),
  sampleAvailable: z.string().min(1, 'Please select sample availability').optional(),
  sampleLeadTimeDays: z.number().int().min(1, 'Sample lead time must be at least 1 day').optional(),
  productionLeadTimeDays: z.number().int().min(1, 'Production lead time must be at least 1 day').optional(),
  minOrderQty: z.number().int().min(1, 'MOQ must be at least 1'),
  monthlyCapacity: z.number().int().min(1, 'Monthly capacity must be at least 1'),
  qualityStandard: z.string().min(1, 'Please select quality standard'),
  complianceStandard: z.string().min(1, 'Please select compliance standard'),
  batchNumber: z.string().min(3, 'Batch number is required'),
  exFactoryPrice: z.number().min(0, 'Ex-factory price cannot be negative'),
  quotedUnitPrice: z.number().min(0.01, 'Quoted unit price must be greater than 0'),
  setupCost: z.number().min(0, 'Setup cost cannot be negative'),
  stock: z.number().int().min(0, 'Stock cannot be negative'),
  description: z.string().min(20, 'Description must be at least 20 characters')
}).refine((data) => data.quotedUnitPrice >= data.exFactoryPrice, {
  path: ['quotedUnitPrice'],
  message: 'Quoted unit price should be greater than or equal to ex-factory price'
});

interface AddWhiteLabelProductPageProps {
  editPayload?: any;
}

const productCategoryOptions = [
  { value: 'skincare', label: 'Skincare' },
  { value: 'haircare', label: 'Haircare' },
  { value: 'supplements', label: 'Supplements' },
  { value: 'home_care', label: 'Home Care' },
  { value: 'personal_care', label: 'Personal Care' },
  { value: 'lifestyle_goods', label: 'Lifestyle Goods' }
];

const formulationTypeOptions = [
  { value: 'standard_formula', label: 'Standard Formula' },
  { value: 'custom_formula', label: 'Custom Formula' },
  { value: 'client_provided_spec', label: 'Client Provided Spec' },
  { value: 'performance_spec', label: 'Performance Spec Based' }
];

const customizationLevelOptions = [
  { value: 'label_only', label: 'Label Only' },
  { value: 'label_and_packaging', label: 'Label + Packaging' },
  { value: 'full_product_customization', label: 'Full Product Customization' },
  { value: 'end_to_end_private_label', label: 'End-to-end Private Label' }
];

const privateLabelSupportOptions = [
  { value: 'design_support', label: 'Design Support' },
  { value: 'regulatory_support', label: 'Regulatory Support' },
  { value: 'both', label: 'Design + Regulatory Support' },
  { value: 'manufacturing_only', label: 'Manufacturing Only' }
];

const packagingOptions = [
  { value: 'retail_ready', label: 'Retail Ready Packaging' },
  { value: 'premium_pack', label: 'Premium Packaging' },
  { value: 'sustainable_pack', label: 'Sustainable Packaging' },
  { value: 'bulk_pack', label: 'Bulk Packaging' }
];

const sampleAvailableOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'on_request', label: 'On Request' },
  { value: 'no', label: 'No' }
];

const qualityStandardOptions = [
  { value: 'iso_9001', label: 'ISO 9001' },
  { value: 'gmp', label: 'GMP' },
  { value: 'haccp', label: 'HACCP' },
  { value: 'internal_standard', label: 'Internal Standard' }
];

const complianceStandardOptions = [
  { value: 'fssai', label: 'FSSAI' },
  { value: 'bis', label: 'BIS' },
  { value: 'ce', label: 'CE' },
  { value: 'rohs', label: 'RoHS' },
  { value: 'custom_regulatory', label: 'Custom Regulatory Requirement' }
];

const AddWhiteLabelProductPage: React.FC<AddWhiteLabelProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(whiteLabelProductSchema),
    defaultValues: {
      productCategory: '',
      formulationType: '',
      customizationLevel: '',
      privateLabelSupport: '',
      minOrderQty: 100,
      monthlyCapacity: 10000,
      qualityStandard: '',
      complianceStandard: '',
      exFactoryPrice: 0,
      quotedUnitPrice: 0,
      setupCost: 0,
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
        sellerSubType: 'white_label',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('White Label Product Payload:', payload);
      toast.success('White label product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add white label product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add White Label Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Manufacturer • Subcategory: White Label Production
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
        <h2 className="text-lg font-semibold text-gray-900">Product & Market Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Product Category *" options={productCategoryOptions} {...register('productCategory')} error={errors.productCategory?.message} />
          <FormSelect label="Formulation / Spec Type *" options={formulationTypeOptions} {...register('formulationType')} error={errors.formulationType?.message} />
          <FormInput label="Target Market *" placeholder="e.g. India retail, US D2C" {...register('targetMarket')} error={errors.targetMarket?.message} />
          <FormSelect label="Customization Level *" options={customizationLevelOptions} {...register('customizationLevel')} error={errors.customizationLevel?.message} />
          <FormSelect label="Private Label Support *" options={privateLabelSupportOptions} {...register('privateLabelSupport')} error={errors.privateLabelSupport?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Capacity, Quality & Commercials</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <FormInput type="number" label="Minimum Order Qty *" {...register('minOrderQty', { valueAsNumber: true })} error={errors.minOrderQty?.message} />
          <FormInput type="number" label="Monthly Capacity *" {...register('monthlyCapacity', { valueAsNumber: true })} error={errors.monthlyCapacity?.message} />
          <FormSelect label="Quality Standard *" options={qualityStandardOptions} {...register('qualityStandard')} error={errors.qualityStandard?.message} />
          <FormSelect label="Compliance Standard *" options={complianceStandardOptions} {...register('complianceStandard')} error={errors.complianceStandard?.message} />
          <FormInput label="Batch Number *" {...register('batchNumber')} error={errors.batchNumber?.message} />
          <FormInput type="number" step="0.01" label="Ex-factory Price" {...register('exFactoryPrice', { valueAsNumber: true })} error={errors.exFactoryPrice?.message} />
          <FormInput type="number" step="0.01" label="Quoted Unit Price *" {...register('quotedUnitPrice', { valueAsNumber: true })} error={errors.quotedUnitPrice?.message} />
          <FormInput type="number" step="0.01" label="Setup Cost" {...register('setupCost', { valueAsNumber: true })} error={errors.setupCost?.message} />
          <FormInput type="number" label="Available Stock" {...register('stock', { valueAsNumber: true })} error={errors.stock?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture full white-label scope: customization boundaries, QA workflow, regulatory notes, production timeline, and onboarding requirements..."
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

export default AddWhiteLabelProductPage;
