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

const sportsProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  sportsCategory: z.string().min(1, 'Please select sports category'),
  sportType: z.string().min(1, 'Please select sport type'),
  brand: z.string().min(2, 'Brand is required'),
  material: z.string().min(2, 'Material is required'),
  size: z.string().min(1, 'Please provide size/details'),
  ageGroup: z.string().min(1, 'Please select age group'),
  skillLevel: z.string().min(1, 'Please select skill level'),
  usageLocation: z.string().min(1, 'Please select usage location'),
  safetyCertification: z.string().optional(),
  weight: z.string().min(1, 'Weight is required'),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  careInstructions: z.string().min(5, 'Care instructions are required'),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

interface AddSportsProductPageProps {
  editPayload?: any;
}

const sportsCategoryOptions = [
  { value: 'fitness', label: 'Fitness Equipment' },
  { value: 'outdoor', label: 'Outdoor Sports Gear' },
  { value: 'team_sports', label: 'Team Sports' },
  { value: 'racket_sports', label: 'Racket Sports' },
  { value: 'cycling', label: 'Cycling' },
  { value: 'camping', label: 'Camping & Hiking' }
];

const sportTypeOptions = [
  { value: 'cricket', label: 'Cricket' },
  { value: 'football', label: 'Football' },
  { value: 'badminton', label: 'Badminton' },
  { value: 'gym_training', label: 'Gym & Training' },
  { value: 'running', label: 'Running' },
  { value: 'multi_sport', label: 'Multi Sport' }
];

const ageGroupOptions = [
  { value: 'kids', label: 'Kids' },
  { value: 'teen', label: 'Teen' },
  { value: 'adult', label: 'Adult' },
  { value: 'all_age', label: 'All Age Groups' }
];

const skillLevelOptions = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
  { value: 'professional', label: 'Professional' }
];

const usageLocationOptions = [
  { value: 'indoor', label: 'Indoor' },
  { value: 'outdoor', label: 'Outdoor' },
  { value: 'both', label: 'Indoor & Outdoor' }
];

const AddSportsProductPage: React.FC<AddSportsProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(sportsProductSchema),
    defaultValues: {
      sportsCategory: '',
      sportType: '',
      ageGroup: '',
      skillLevel: '',
      usageLocation: '',
      safetyCertification: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'individual_retail',
        sellerSubType: 'sports',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Sports Product Payload:', payload);
      toast.success('Sports product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add sports product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Sports Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Individual Retail • Subcategory: Sports &amp; Outdoor
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Sports Product'}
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
            label="Sports Category *"
            options={sportsCategoryOptions}
            {...register('sportsCategory')}
            error={errors.sportsCategory?.message}
          />

          <FormSelect
            label="Sport Type *"
            options={sportTypeOptions}
            {...register('sportType')}
            error={errors.sportType?.message}
          />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Sports Specifications</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput
            label="Material *"
            {...register('material')}
            error={errors.material?.message}
          />

          <FormInput
            label="Size / Variant *"
            placeholder="e.g. Size 5, M, 10kg"
            {...register('size')}
            error={errors.size?.message}
          />

          <FormSelect
            label="Age Group *"
            options={ageGroupOptions}
            {...register('ageGroup')}
            error={errors.ageGroup?.message}
          />

          <FormSelect
            label="Skill Level *"
            options={skillLevelOptions}
            {...register('skillLevel')}
            error={errors.skillLevel?.message}
          />

          <FormSelect
            label="Usage Location *"
            options={usageLocationOptions}
            {...register('usageLocation')}
            error={errors.usageLocation?.message}
          />

          <FormInput
            label="Safety Certification"
            placeholder="e.g. CE, ASTM, ISO"
            {...register('safetyCertification')}
            error={errors.safetyCertification?.message}
          />

          <FormInput
            label="Weight *"
            placeholder="e.g. 450g"
            {...register('weight')}
            error={errors.weight?.message}
          />

          <FormInput
            label="Care Instructions *"
            placeholder="e.g. Keep dry after use"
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
          placeholder="Describe performance, durability, fit, and key usage details..."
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

export default AddSportsProductPage;
