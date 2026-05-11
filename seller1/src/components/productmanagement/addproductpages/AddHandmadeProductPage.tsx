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

const handmadeProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  handmadeCategory: z.string().min(1, 'Please select handmade category'),
  craftType: z.string().min(2, 'Craft type is required'),
  artisanName: z.string().min(2, 'Artisan name is required'),
  material: z.string().min(2, 'Material is required'),
  technique: z.string().min(2, 'Technique is required'),
  colorPalette: z.string().min(2, 'Color palette is required'),
  dimensions: z.string().min(3, 'Dimensions are required'),
  customizationAvailable: z.string().min(1, 'Please select customization option'),
  productionTimeDays: z.number().int().min(1, 'Production time must be at least 1 day'),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  careInstructions: z.string().min(5, 'Care instructions are required'),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

interface AddHandmadeProductPageProps {
  editPayload?: any;
}

const handmadeCategoryOptions = [
  { value: 'home_crafts', label: 'Home Crafts' },
  { value: 'handmade_jewelry', label: 'Handmade Jewelry' },
  { value: 'art_paintings', label: 'Art & Paintings' },
  { value: 'textile_crafts', label: 'Textile Crafts' },
  { value: 'ceramics_pottery', label: 'Ceramics & Pottery' },
  { value: 'wood_crafts', label: 'Wood Crafts' }
];

const customizationOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'limited', label: 'Limited Customization' }
];

const AddHandmadeProductPage: React.FC<AddHandmadeProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(handmadeProductSchema),
    defaultValues: {
      handmadeCategory: '',
      customizationAvailable: '',
      productionTimeDays: 3,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'individual_retail',
        sellerSubType: 'handmade',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Handmade Product Payload:', payload);
      toast.success('Handmade product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add handmade product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Handmade Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Individual Retail • Subcategory: Handmade &amp; Crafts
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Handmade Product'}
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

          <FormSelect
            label="Handmade Category *"
            options={handmadeCategoryOptions}
            {...register('handmadeCategory')}
            error={errors.handmadeCategory?.message}
          />

          <FormInput
            label="Craft Type *"
            placeholder="e.g. Macrame, Resin Art"
            {...register('craftType')}
            error={errors.craftType?.message}
          />

          <FormInput
            label="Artisan Name *"
            {...register('artisanName')}
            error={errors.artisanName?.message}
          />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Craft Details</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput
            label="Material *"
            {...register('material')}
            error={errors.material?.message}
          />

          <FormInput
            label="Technique *"
            placeholder="e.g. Handwoven, Handpainted"
            {...register('technique')}
            error={errors.technique?.message}
          />

          <FormInput
            label="Color Palette *"
            {...register('colorPalette')}
            error={errors.colorPalette?.message}
          />

          <FormInput
            label="Dimensions (L x W x H) *"
            placeholder="e.g. 10 x 6 x 2 inches"
            {...register('dimensions')}
            error={errors.dimensions?.message}
          />

          <FormSelect
            label="Customization Available *"
            options={customizationOptions}
            {...register('customizationAvailable')}
            error={errors.customizationAvailable?.message}
          />

          <FormInput
            type="number"
            label="Production Time (Days) *"
            {...register('productionTimeDays', { valueAsNumber: true })}
            error={errors.productionTimeDays?.message}
          />

          <FormInput
            label="Care Instructions *"
            placeholder="e.g. Keep away from water"
            {...register('careInstructions')}
            error={errors.careInstructions?.message}
          />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe handmade uniqueness, process, inspiration, and product highlights..."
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

export default AddHandmadeProductPage;
