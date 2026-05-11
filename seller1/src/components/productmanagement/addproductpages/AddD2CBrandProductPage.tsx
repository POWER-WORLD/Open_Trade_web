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

const d2cBrandProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  d2cBrandName: z.string().min(2, 'D2C brand name is required'),
  productCategory: z.string().min(1, 'Please select product category'),
  productLine: z.string().min(2, 'Product line is required'),
  launchCollection: z.string().min(2, 'Launch collection is required'),
  targetAudience: z.string().min(2, 'Target audience is required'),
  brandVoice: z.string().min(2, 'Brand voice is required'),
  uspStatement: z.string().min(5, 'USP statement is required'),
  channelStrategy: z.string().min(1, 'Please select channel strategy').optional(),
  websitePrimaryChannel: z.string().min(1, 'Please select website primary channel status').optional(),
  marketplacePresence: z.string().min(1, 'Please select marketplace presence').optional(),
  subscriptionEligible: z.string().min(1, 'Please select subscription eligibility').optional(),
  bundlingEligible: z.string().min(1, 'Please select bundling eligibility').optional(),
  packagingExperience: z.string().min(1, 'Please select packaging experience').optional(),
  returnPolicyDays: z.number().int().min(0, 'Return policy days cannot be negative').optional(),
  shippingSlaDays: z.number().int().min(1, 'Shipping SLA must be at least 1 day').optional(),
  qualityStandard: z.string().min(1, 'Please select quality standard').optional(),
  complianceRequirement: z.string().min(2, 'Compliance requirement is required').optional(),
  productionCostPerUnit: z.number().min(0, 'Production cost cannot be negative').optional(),
  sellingPrice: z.number().min(0.01, 'Selling price must be greater than 0').optional(),
  mrp: z.number().min(0.01, 'MRP must be greater than 0').optional(),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  stockUnits: z.number().int().min(0, 'Stock units cannot be negative').optional(),
  reorderPointUnits: z.number().int().min(0, 'Reorder point cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddD2CBrandProductPageProps {
  editPayload?: any;
}

const productCategoryOptions = [
  { value: 'fashion', label: 'Fashion' },
  { value: 'beauty_personal_care', label: 'Beauty & Personal Care' },
  { value: 'home_living', label: 'Home & Living' },
  { value: 'wellness', label: 'Wellness' },
  { value: 'food_beverage', label: 'Food & Beverage' },
  { value: 'electronics_accessories', label: 'Electronics Accessories' }
];

const channelStrategyOptions = [
  { value: 'website_only', label: 'Website Only' },
  { value: 'website_plus_marketplace', label: 'Website + Marketplace' },
  { value: 'omnichannel_d2c', label: 'Omnichannel D2C' },
  { value: 'community_led', label: 'Community-led D2C' }
];

const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const packagingExperienceOptions = [
  { value: 'minimal', label: 'Minimal Packaging' },
  { value: 'premium_unboxing', label: 'Premium Unboxing' },
  { value: 'eco_friendly', label: 'Eco-friendly Packaging' },
  { value: 'gift_ready', label: 'Gift-ready Packaging' }
];

const qualityStandardOptions = [
  { value: 'iso_9001', label: 'ISO 9001' },
  { value: 'gmp', label: 'GMP' },
  { value: 'fssai', label: 'FSSAI' },
  { value: 'internal_qc', label: 'Internal QC Standard' }
];

const AddD2CBrandProductPage: React.FC<AddD2CBrandProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(d2cBrandProductSchema),
    defaultValues: {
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
        sellerSubType: 'd2c_brand',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('D2C Brand Product Payload:', payload);
      toast.success('D2C brand product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add D2C brand product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add D2C Brand Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Private Label • Subcategory: Direct-to-Consumer Brand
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
        <h2 className="text-lg font-semibold text-gray-900">Brand & Product Strategy</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormInput label="D2C Brand Name *" {...register('d2cBrandName')} error={errors.d2cBrandName?.message} />
          <FormSelect label="Product Category *" options={productCategoryOptions} {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Product Line *" placeholder="e.g. Daily Essentials" {...register('productLine')} error={errors.productLine?.message} />
          <FormInput label="Launch Collection *" placeholder="e.g. Summer 2026" {...register('launchCollection')} error={errors.launchCollection?.message} />
          <FormInput label="Target Audience *" placeholder="e.g. Gen Z urban buyers" {...register('targetAudience')} error={errors.targetAudience?.message} />
          <FormInput label="Brand Voice *" placeholder="e.g. Minimal, bold, premium" {...register('brandVoice')} error={errors.brandVoice?.message} />
          <FormInput label="USP Statement *" placeholder="e.g. Clean ingredients + fast delivery" {...register('uspStatement')} error={errors.uspStatement?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture complete D2C details: audience fit, channel economics, retention hooks (bundles/subscription), service policies, and growth assumptions..."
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

export default AddD2CBrandProductPage;
