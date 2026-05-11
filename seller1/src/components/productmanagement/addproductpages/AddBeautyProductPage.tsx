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

const beautyProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  beautyCategory: z.string().min(1, 'Please select beauty category'),
  brand: z.string().min(2, 'Brand is required'),
  productForm: z.string().min(1, 'Please select product form'),
  skinType: z.string().min(1, 'Please select target skin type'),
  concernType: z.string().min(1, 'Please select beauty concern'),
  keyIngredients: z.string().min(3, 'Key ingredients are required'),
  netQuantity: z.string().min(2, 'Net quantity is required'),
  fragrance: z.string().min(1, 'Please select fragrance type'),
  usageTime: z.string().min(1, 'Please select usage time'),
  expiryMonths: z.number().int().min(1, 'Expiry months must be at least 1'),
  batchCode: z.string().min(3, 'Batch code is required'),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  howToUse: z.string().min(10, 'How to use is required'),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

type BeautyProductFormData = z.infer<typeof beautyProductSchema>;

interface AddBeautyProductPageProps {
  editPayload?: any;
}

const beautyCategoryOptions = [
  { value: 'skincare', label: 'Skincare' },
  { value: 'haircare', label: 'Haircare' },
  { value: 'makeup', label: 'Makeup' },
  { value: 'bodycare', label: 'Body Care' },
  { value: 'fragrance', label: 'Fragrance' },
  { value: 'personal_hygiene', label: 'Personal Hygiene' }
];

const productFormOptions = [
  { value: 'cream', label: 'Cream' },
  { value: 'gel', label: 'Gel' },
  { value: 'serum', label: 'Serum' },
  { value: 'oil', label: 'Oil' },
  { value: 'powder', label: 'Powder' },
  { value: 'liquid', label: 'Liquid' }
];

const skinTypeOptions = [
  { value: 'all', label: 'All Skin Types' },
  { value: 'dry', label: 'Dry Skin' },
  { value: 'oily', label: 'Oily Skin' },
  { value: 'combination', label: 'Combination Skin' },
  { value: 'sensitive', label: 'Sensitive Skin' }
];

const concernTypeOptions = [
  { value: 'hydration', label: 'Hydration' },
  { value: 'acne_control', label: 'Acne Control' },
  { value: 'anti_aging', label: 'Anti-Aging' },
  { value: 'brightening', label: 'Brightening' },
  { value: 'sun_protection', label: 'Sun Protection' }
];

const fragranceOptions = [
  { value: 'fragrance_free', label: 'Fragrance Free' },
  { value: 'mild', label: 'Mild Fragrance' },
  { value: 'strong', label: 'Strong Fragrance' }
];

const usageTimeOptions = [
  { value: 'day', label: 'Day Use' },
  { value: 'night', label: 'Night Use' },
  { value: 'both', label: 'Day & Night' }
];

const AddBeautyProductPage: React.FC<AddBeautyProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(beautyProductSchema),
    defaultValues: {
      beautyCategory: '',
      productForm: '',
      skinType: 'all',
      concernType: '',
      fragrance: '',
      usageTime: '',
      expiryMonths: 24,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'individual_retail',
        sellerSubType: 'beauty',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Beauty Product Payload:', payload);
      toast.success('Beauty product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add beauty product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Beauty Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Individual Retail • Subcategory: Beauty &amp; Personal Care
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Beauty Product'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Basic Information</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput
            label="Product Name *"
            {...register('productName')}
            error={errors.productName?.message}
          />

          <FormInput
            label="Brand *"
            {...register('brand')}
            error={errors.brand?.message}
          />

          <FormSelect
            label="Beauty Category *"
            options={beautyCategoryOptions}
            {...register('beautyCategory')}
            error={errors.beautyCategory?.message}
          />

          <FormSelect
            label="Product Form *"
            options={productFormOptions}
            {...register('productForm')}
            error={errors.productForm?.message}
          />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Beauty Details</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormSelect
            label="Target Skin Type *"
            options={skinTypeOptions}
            {...register('skinType')}
            error={errors.skinType?.message}
          />

          <FormSelect
            label="Concern Type *"
            options={concernTypeOptions}
            {...register('concernType')}
            error={errors.concernType?.message}
          />

          <FormInput
            label="Key Ingredients *"
            placeholder="e.g. Niacinamide, Hyaluronic Acid"
            {...register('keyIngredients')}
            error={errors.keyIngredients?.message}
          />

          <FormInput
            label="Net Quantity *"
            placeholder="e.g. 100 ml / 50 g"
            {...register('netQuantity')}
            error={errors.netQuantity?.message}
          />

          <FormSelect
            label="Fragrance *"
            options={fragranceOptions}
            {...register('fragrance')}
            error={errors.fragrance?.message}
          />

          <FormSelect
            label="Usage Time *"
            options={usageTimeOptions}
            {...register('usageTime')}
            error={errors.usageTime?.message}
          />

          <FormInput
            type="number"
            label="Expiry (Months) *"
            {...register('expiryMonths', { valueAsNumber: true })}
            error={errors.expiryMonths?.message}
          />

          <FormInput
            label="Batch Code *"
            {...register('batchCode')}
            error={errors.batchCode?.message}
          />

          <FormInput
            label="How To Use *"
            placeholder="e.g. Apply on clean skin twice daily"
            {...register('howToUse')}
            error={errors.howToUse?.message}
          />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe benefits, texture, routine fit, and key product highlights..."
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

export default AddBeautyProductPage;
