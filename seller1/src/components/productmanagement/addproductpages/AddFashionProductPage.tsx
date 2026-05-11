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
import { useAuth } from '@/contexts/AuthContext';
import { createProductFromDynamicPayload } from '@/services/productService';

const { useForm } = require('react-hook-form');

const ButtonAny: any = Button as any;
const FormInputAny: any = FormInput as any;
const FormSelectAny: any = FormSelect as any;
const RichTextEditorAny: any = RichTextEditor as any;
const ProductImagesFieldAny: any = ProductImagesField as any;

const fashionProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  fashionCategory: z.string().min(1, 'Please select a fashion category'),
  gender: z.string().min(1, 'Please select a target gender'),
  brand: z.string().min(2, 'Brand name is required'),
  material: z.string().min(2, 'Material is required'),
  color: z.string().min(2, 'Color is required'),
  sizeType: z.string().min(1, 'Please select a size type'),
  season: z.string().optional(),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  washCare: z.string().min(5, 'Wash care details are required'),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

const fashionCategoryOptions = [
  { value: 'mens_wear', label: "Men's Wear" },
  { value: 'womens_wear', label: "Women's Wear" },
  { value: 'kids_wear', label: 'Kids Wear' },
  { value: 'ethnic_wear', label: 'Ethnic Wear' },
  { value: 'footwear', label: 'Footwear' },
  { value: 'accessories', label: 'Fashion Accessories' }
];

const genderOptions = [
  { value: 'men', label: 'Men' },
  { value: 'women', label: 'Women' },
  { value: 'unisex', label: 'Unisex' },
  { value: 'kids', label: 'Kids' }
];

const sizeTypeOptions = [
  { value: 'alpha', label: 'Alpha (XS, S, M, L, XL)' },
  { value: 'numeric', label: 'Numeric (28, 30, 32...)' },
  { value: 'free_size', label: 'Free Size' }
];

const seasonOptions = [
  { value: 'all_season', label: 'All Season' },
  { value: 'summer', label: 'Summer' },
  { value: 'winter', label: 'Winter' },
  { value: 'festive', label: 'Festive' }
];

const AddFashionProductPage = ({ editPayload }: { editPayload?: any }) => {
  const { token } = useAuth() as any;
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(fashionProductSchema),
    defaultValues: {
      fashionCategory: '',
      gender: '',
      sizeType: '',
      season: 'all_season',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'individual_retail',
        sellerSubType: 'fashion',
        ...data,
        ...getImagePayload()
      };

      if ((window as any).__submitSellerProduct) {
        await (window as any).__submitSellerProduct(payload);
      } else {
        if (!token) {
          throw new Error('Authentication required. Please login again.');
        }

        await createProductFromDynamicPayload({ token, payload } as any);
      }

      console.log('Fashion Product Payload:', payload);
      toast.success('Fashion product added successfully');
      reset();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to add fashion product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Fashion Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Individual Retail • Subcategory: Fashion &amp; Apparel
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Fashion Product'}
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
            label="Fashion Category *"
            options={fashionCategoryOptions}
            {...register('fashionCategory')}
            error={errors.fashionCategory?.message}
          />

          <FormSelectAny
            label="Target Gender *"
            options={genderOptions}
            {...register('gender')}
            error={errors.gender?.message}
          />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Fashion Attributes</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInputAny
            label="Material *"
            {...register('material')}
            error={errors.material?.message}
          />

          <FormInputAny
            label="Color *"
            {...register('color')}
            error={errors.color?.message}
          />

          <FormSelectAny
            label="Size Type *"
            options={sizeTypeOptions}
            {...register('sizeType')}
            error={errors.sizeType?.message}
          />

          <FormSelectAny
            label="Season"
            options={seasonOptions}
            {...register('season')}
            error={errors.season?.message}
          />

          <FormInputAny
            label="Wash Care Instructions *"
            {...register('washCare')}
            error={errors.washCare?.message}
          />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe fabric quality, fitting, use-case, and key styling details..."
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

export default AddFashionProductPage;
