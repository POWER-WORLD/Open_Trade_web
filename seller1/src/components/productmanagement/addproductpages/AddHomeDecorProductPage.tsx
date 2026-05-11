"use client";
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
const FormInputAny: any = FormInput as any;
const FormSelectAny: any = FormSelect as any;
const RichTextEditorAny: any = RichTextEditor as any;
const ProductImagesFieldAny: any = ProductImagesField as any;

const homeDecorProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  decorCategory: z.string().min(1, 'Please select decor category'),
  styleTheme: z.string().min(1, 'Please select style/theme'),
  brand: z.string().min(2, 'Brand is required'),
  primaryMaterial: z.string().min(2, 'Primary material is required'),
  colorFinish: z.string().min(2, 'Color/finish is required'),
  roomType: z.string().min(1, 'Please select room type'),
  dimensions: z.string().min(3, 'Dimensions are required'),
  assemblyRequired: z.string().min(1, 'Please choose assembly requirement'),
  careInstructions: z.string().min(5, 'Care instructions are required'),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

const decorCategoryOptions = [
  { value: 'wall_decor', label: 'Wall Decor' },
  { value: 'lighting', label: 'Decorative Lighting' },
  { value: 'furnishing', label: 'Home Furnishing' },
  { value: 'tabletop', label: 'Tabletop Decor' },
  { value: 'storage_decor', label: 'Decorative Storage' },
  { value: 'garden_decor', label: 'Garden Decor' }
];

const styleThemeOptions = [
  { value: 'modern', label: 'Modern' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'boho', label: 'Boho' },
  { value: 'traditional', label: 'Traditional' },
  { value: 'rustic', label: 'Rustic' },
  { value: 'industrial', label: 'Industrial' }
];

const roomTypeOptions = [
  { value: 'living_room', label: 'Living Room' },
  { value: 'bedroom', label: 'Bedroom' },
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'dining', label: 'Dining Area' },
  { value: 'bathroom', label: 'Bathroom' },
  { value: 'multi_room', label: 'Multi-room' }
];

const assemblyRequiredOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'partial', label: 'Partial Assembly' }
];

const AddHomeDecorProductPage = ({ editPayload }: { editPayload?: any }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(homeDecorProductSchema),
    defaultValues: {
      decorCategory: '',
      styleTheme: '',
      roomType: '',
      assemblyRequired: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'individual_retail',
        sellerSubType: 'home_decor',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Home Decor Product Payload:', payload);
      toast.success('Home decor product added successfully');
      reset();
    } catch (error: any) {
      toast.error('Failed to add home decor product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Home Decor Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Individual Retail • Subcategory: Home &amp; Decor
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Home Decor Product'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Basic Information</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInputAny
            label="Product Name *"
            {...register('productName')}
            error={errors.productName?.message}
          />

          <FormInputAny
            label="Brand *"
            {...register('brand')}
            error={errors.brand?.message}
          />

          <FormSelectAny
            label="Decor Category *"
            options={decorCategoryOptions}
            {...register('decorCategory')}
            error={errors.decorCategory?.message}
          />

          <FormSelectAny
            label="Style / Theme *"
            options={styleThemeOptions}
            {...register('styleTheme')}
            error={errors.styleTheme?.message}
          />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Decor Specifications</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInputAny
            label="Primary Material *"
            {...register('primaryMaterial')}
            error={errors.primaryMaterial?.message}
          />

          <FormInputAny
            label="Color / Finish *"
            {...register('colorFinish')}
            error={errors.colorFinish?.message}
          />

          <FormSelectAny
            label="Room Type *"
            options={roomTypeOptions}
            {...register('roomType')}
            error={errors.roomType?.message}
          />

          <FormInputAny
            label="Dimensions (L x W x H) *"
            placeholder="e.g. 24 x 18 x 12 inches"
            {...register('dimensions')}
            error={errors.dimensions?.message}
          />

          <FormSelectAny
            label="Assembly Required *"
            options={assemblyRequiredOptions}
            {...register('assemblyRequired')}
            error={errors.assemblyRequired?.message}
          />

          <FormInputAny
            label="Care Instructions *"
            placeholder="e.g. Wipe with dry cloth"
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
          placeholder="Describe design style, use-case, placement suggestions, and product highlights..."
        />
        {errors.description && <p className="mt-1.5 text-sm text-red-600">{String(errors.description.message)}</p>}
      </div>
      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Product Images</h2>
        <ProductImagesFieldAny value={images} onChange={handleImagesChange} />
      </div>
      {isDirty && (
        <div className="fixed bottom-6 right-6 bg-white border border-yellow-200 shadow-lg rounded-lg p-3">
          <p className="text-sm text-gray-700">You have unsaved changes</p>
        </div>
      )}
    </form>
  );
};

export default AddHomeDecorProductPage
