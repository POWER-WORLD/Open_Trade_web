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

const multiCategoryProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  primaryDepartment: z.string().min(1, 'Please select primary department'),
  secondaryDepartment: z.string().optional(),
  brand: z.string().min(2, 'Brand is required'),
  productLine: z.string().min(2, 'Product line is required'),
  sourcingType: z.string().min(1, 'Please select sourcing type').optional(),
  supplierCode: z.string().min(3, 'Supplier code is required'),
  fulfillmentType: z.string().min(1, 'Please select fulfillment type').optional(),
  packagingType: z.string().min(1, 'Please select packaging type').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  barcode: z.string().min(4, 'Barcode/GTIN is required').optional(),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  minOrderQty: z.number().int().min(1, 'Minimum order quantity must be at least 1').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  returnWindowDays: z.number().int().min(0, 'Return window cannot be negative').optional(),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

interface AddMultiCategoryProductPageProps {
  editPayload?: any;
}

const primaryDepartmentOptions = [
  { value: 'fashion', label: 'Fashion' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'home_kitchen', label: 'Home & Kitchen' },
  { value: 'beauty_personal_care', label: 'Beauty & Personal Care' },
  { value: 'sports_fitness', label: 'Sports & Fitness' },
  { value: 'books_stationery', label: 'Books & Stationery' }
];

const secondaryDepartmentOptions = [
  { value: 'none', label: 'None' },
  { value: 'fashion', label: 'Fashion' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'home_kitchen', label: 'Home & Kitchen' },
  { value: 'beauty_personal_care', label: 'Beauty & Personal Care' },
  { value: 'sports_fitness', label: 'Sports & Fitness' },
  { value: 'books_stationery', label: 'Books & Stationery' }
];

const sourcingTypeOptions = [
  { value: 'owned_inventory', label: 'Owned Inventory' },
  { value: 'consignment', label: 'Consignment' },
  { value: 'third_party_supply', label: 'Third-party Supplier' },
  { value: 'mixed', label: 'Mixed Sourcing' }
];

const fulfillmentTypeOptions = [
  { value: 'self_fulfilled', label: 'Self Fulfilled' },
  { value: 'warehouse_fulfilled', label: 'Warehouse Fulfilled' },
  { value: 'hybrid', label: 'Hybrid Fulfillment' }
];

const packagingTypeOptions = [
  { value: 'standard', label: 'Standard Packaging' },
  { value: 'branded', label: 'Branded Packaging' },
  { value: 'eco_friendly', label: 'Eco-friendly Packaging' },
  { value: 'fragile_safe', label: 'Fragile-safe Packaging' }
];

const taxClassOptions = [
  { value: 'gst_0', label: 'GST 0%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_28', label: 'GST 28%' }
];

const AddMultiCategoryProductPage: React.FC<AddMultiCategoryProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(multiCategoryProductSchema),
    defaultValues: {
      primaryDepartment: '',
      secondaryDepartment: 'none',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'business_seller',
        sellerSubType: 'multi_category',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Multi-category Product Payload:', payload);
      toast.success('Multi-category product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Multi-Category Store Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Business Seller • Subcategory: Multi-Category Store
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
        <h2 className="text-lg font-semibold text-gray-900">Business Product Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormSelect label="Primary Department *" options={primaryDepartmentOptions} {...register('primaryDepartment')} error={errors.primaryDepartment?.message} />
          <FormSelect label="Secondary Department" options={secondaryDepartmentOptions} {...register('secondaryDepartment')} error={errors.secondaryDepartment?.message} />
          <FormInput label="Product Line *" placeholder="e.g. Essentials, Premium" {...register('productLine')} error={errors.productLine?.message} />
          <FormInput label="Supplier Code *" {...register('supplierCode')} error={errors.supplierCode?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe product features, department fit, handling details, and value proposition..."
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

export default AddMultiCategoryProductPage;
