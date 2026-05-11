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

const ownBrandProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  ownBrandName: z.string().min(2, 'Own brand name is required'),
  brandRegistrationType: z.string().min(1, 'Please select brand registration type'),
  productCategory: z.string().min(1, 'Please select product category'),
  productLine: z.string().min(2, 'Product line is required'),
  brandPositioning: z.string().min(2, 'Brand positioning is required'),
  targetAudience: z.string().min(2, 'Target audience is required'),
  uspStatement: z.string().min(5, 'USP statement is required'),
  manufacturingModel: z.string().min(1, 'Please select manufacturing model').optional(),
  packagingStyle: z.string().min(1, 'Please select packaging style').optional(),
  labelCompliance: z.string().min(2, 'Label compliance details are required').optional(),
  qualityStandard: z.string().min(1, 'Please select quality standard').optional(),
  certificationType: z.string().min(2, 'Certification details are required').optional(),
  launchStage: z.string().min(1, 'Please select launch stage').optional(),
  marketChannel: z.string().min(1, 'Please select market channel').optional(),
  moqUnits: z.number().int().min(1, 'MOQ units must be at least 1').optional(),
  leadTimeDays: z.number().int().min(1, 'Lead time must be at least 1 day').optional(),
  productionCostPerUnit: z.number().min(0, 'Production cost cannot be negative').optional(),
  sellingPrice: z.number().min(0.01, 'Selling price must be greater than 0').optional(),
  mrp: z.number().min(0.01, 'MRP must be greater than 0').optional(),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  stockUnits: z.number().int().min(0, 'Stock units cannot be negative').optional(),
  reorderPointUnits: z.number().int().min(0, 'Reorder point cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddOwnBrandProductPageProps {
  editPayload?: any;
}

const brandRegistrationOptions = [
  { value: 'trademark_registered', label: 'Trademark Registered' },
  { value: 'tm_applied', label: 'Trademark Applied' },
  { value: 'brand_pending', label: 'Brand Registration Pending' }
];

const productCategoryOptions = [
  { value: 'fashion', label: 'Fashion' },
  { value: 'beauty', label: 'Beauty & Personal Care' },
  { value: 'home_living', label: 'Home & Living' },
  { value: 'food_beverage', label: 'Food & Beverage' },
  { value: 'electronics_accessories', label: 'Electronics Accessories' },
  { value: 'wellness', label: 'Wellness' }
];

const manufacturingModelOptions = [
  { value: 'in_house', label: 'In-house Manufacturing' },
  { value: 'contract_manufacturing', label: 'Contract Manufacturing' },
  { value: 'white_label_customized', label: 'White Label Customized' },
  { value: 'hybrid', label: 'Hybrid Manufacturing' }
];

const packagingStyleOptions = [
  { value: 'premium', label: 'Premium Packaging' },
  { value: 'eco_friendly', label: 'Eco-friendly Packaging' },
  { value: 'minimal', label: 'Minimal Packaging' },
  { value: 'gift_ready', label: 'Gift Ready Packaging' }
];

const qualityStandardOptions = [
  { value: 'iso_9001', label: 'ISO 9001' },
  { value: 'gmp', label: 'GMP' },
  { value: 'fssai', label: 'FSSAI' },
  { value: 'internal_qc', label: 'Internal QC Standard' }
];

const launchStageOptions = [
  { value: 'pre_launch', label: 'Pre-launch' },
  { value: 'pilot_launch', label: 'Pilot Launch' },
  { value: 'market_live', label: 'Market Live' },
  { value: 'scale_up', label: 'Scale-up Stage' }
];

const marketChannelOptions = [
  { value: 'online_only', label: 'Online Only' },
  { value: 'offline_only', label: 'Offline Only' },
  { value: 'omnichannel', label: 'Omnichannel' },
  { value: 'marketplace_first', label: 'Marketplace First' }
];

const AddOwnBrandProductPage: React.FC<AddOwnBrandProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(ownBrandProductSchema),
    defaultValues: {
      brandRegistrationType: '',
      productCategory: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'private_label',
        sellerSubType: 'own_brand',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Own Brand Product Payload:', payload);
      toast.success('Own-brand product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add own-brand product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Own Brand Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Private Label • Subcategory: Own Brand Owner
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
        <h2 className="text-lg font-semibold text-gray-900">Brand Identity & Product Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormInput label="Own Brand Name *" {...register('ownBrandName')} error={errors.ownBrandName?.message} />
          <FormSelect label="Brand Registration *" options={brandRegistrationOptions} {...register('brandRegistrationType')} error={errors.brandRegistrationType?.message} />
          <FormSelect label="Product Category *" options={productCategoryOptions} {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Product Line *" placeholder="e.g. Essentials, Signature" {...register('productLine')} error={errors.productLine?.message} />
          <FormInput label="Brand Positioning *" placeholder="e.g. Premium everyday care" {...register('brandPositioning')} error={errors.brandPositioning?.message} />
          <FormInput label="Target Audience *" placeholder="e.g. Urban women 25-40" {...register('targetAudience')} error={errors.targetAudience?.message} />
          <FormInput label="USP Statement *" placeholder="e.g. Dermatologically tested formula" {...register('uspStatement')} error={errors.uspStatement?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture complete own-brand details: brand story, product roadmap, quality and compliance assumptions, launch strategy, and scale plan..."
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

export default AddOwnBrandProductPage;
