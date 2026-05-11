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

const supermarketProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  department: z.string().min(1, 'Please select department'),
  productCategory: z.string().min(2, 'Product category is required'),
  brand: z.string().min(2, 'Brand is required'),
  unitType: z.string().min(1, 'Please select unit type'),
  netQuantity: z.string().min(1, 'Net quantity is required'),
  mfgDate: z.string().min(1, 'Manufacturing date is required').optional(),
  expiryDate: z.string().min(1, 'Expiry date is required').optional(),
  batchNumber: z.string().min(3, 'Batch number is required').optional(),
  storageCondition: z.string().min(3, 'Storage condition is required').optional(),
  foodType: z.string().min(1, 'Please select food type').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  barcode: z.string().min(4, 'Barcode is required').optional(),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  reorderLevel: z.number().int().min(0, 'Reorder level cannot be negative').optional(),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

interface AddSupermarketProductPageProps {
  editPayload?: any;
}

const departmentOptions = [
  { value: 'grocery', label: 'Grocery' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'snacks_beverages', label: 'Snacks & Beverages' },
  { value: 'household', label: 'Household Essentials' },
  { value: 'personal_care', label: 'Personal Care' },
  { value: 'fresh_produce', label: 'Fresh Produce' }
];

const unitTypeOptions = [
  { value: 'piece', label: 'Piece' },
  { value: 'gram', label: 'Gram' },
  { value: 'kg', label: 'Kilogram' },
  { value: 'ml', label: 'Milliliter' },
  { value: 'liter', label: 'Liter' },
  { value: 'pack', label: 'Pack' }
];

const foodTypeOptions = [
  { value: 'veg', label: 'Vegetarian' },
  { value: 'non_veg', label: 'Non-Vegetarian' },
  { value: 'na', label: 'Not Applicable' }
];

const taxClassOptions = [
  { value: 'gst_0', label: 'GST 0%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_28', label: 'GST 28%' }
];

const AddSupermarketProductPage: React.FC<AddSupermarketProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(supermarketProductSchema),
    defaultValues: {
      department: '',
      unitType: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'business_seller',
        sellerSubType: 'supermarket',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Supermarket Product Payload:', payload);
      toast.success('Supermarket product added successfully');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Supermarket Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Business Seller • Subcategory: Supermarket / Grocery Store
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
        <h2 className="text-lg font-semibold text-gray-900">Basic Product Info</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormSelect label="Department *" options={departmentOptions} {...register('department')} error={errors.department?.message} />
          <FormInput label="Product Category *" placeholder="e.g. Atta, Juice, Soap" {...register('productCategory')} error={errors.productCategory?.message} />
          <FormSelect label="Unit Type *" options={unitTypeOptions} {...register('unitType')} error={errors.unitType?.message} />
          <FormInput label="Net Quantity *" placeholder="e.g. 1 kg / 500 ml / 6 pcs" {...register('netQuantity')} error={errors.netQuantity?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe ingredients/material, usage, storage, and customer benefits..."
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

export default AddSupermarketProductPage;
