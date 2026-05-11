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

const electronicsProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  electronicsCategory: z.string().min(1, 'Please select electronics category'),
  brand: z.string().min(2, 'Brand is required'),
  modelNumber: z.string().min(2, 'Model number is required'),
  warrantyType: z.string().min(1, 'Please select warranty type'),
  warrantyMonths: z.number().int().min(0, 'Warranty months cannot be negative'),
  powerSource: z.string().min(1, 'Please select power source'),
  connectivity: z.string().optional(),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  replacementPolicy: z.string().min(5, 'Replacement policy is required'),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

const electronicsCategoryOptions = [
  { value: 'mobiles', label: 'Mobile Phones' },
  { value: 'laptops', label: 'Laptops' },
  { value: 'audio', label: 'Audio Devices' },
  { value: 'home_appliances_small', label: 'Small Home Appliances' },
  { value: 'wearables', label: 'Wearables' },
  { value: 'accessories', label: 'Electronics Accessories' }
];

const warrantyTypeOptions = [
  { value: 'manufacturer', label: 'Manufacturer Warranty' },
  { value: 'seller', label: 'Seller Warranty' },
  { value: 'none', label: 'No Warranty' }
];

const powerSourceOptions = [
  { value: 'battery', label: 'Battery' },
  { value: 'corded_electric', label: 'Corded Electric' },
  { value: 'rechargeable', label: 'Rechargeable Battery' },
  { value: 'hybrid', label: 'Corded + Battery' }
];

const AddElectronicsProductPage = ({ editPayload }: { editPayload?: any }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(electronicsProductSchema),
    defaultValues: {
      electronicsCategory: '',
      warrantyType: '',
      powerSource: '',
      connectivity: '',
      warrantyMonths: 12,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'individual_retail',
        sellerSubType: 'electronics',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Electronics Product Payload:', payload);
      toast.success('Electronics product added successfully');
      reset();
    } catch (_error) {
      toast.error('Failed to add electronics product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Electronics Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Individual Retail • Subcategory: Electronics &amp; Gadgets
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Electronics Product'}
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
            label="Electronics Category *"
            options={electronicsCategoryOptions}
            {...register('electronicsCategory')}
            error={errors.electronicsCategory?.message}
          />

          <FormInputAny
            label="Model Number *"
            {...register('modelNumber')}
            error={errors.modelNumber?.message}
          />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Technical Details</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormSelectAny
            label="Warranty Type *"
            options={warrantyTypeOptions}
            {...register('warrantyType')}
            error={errors.warrantyType?.message}
          />

          <FormInputAny
            type="number"
            label="Warranty (Months) *"
            {...register('warrantyMonths', { valueAsNumber: true })}
            error={errors.warrantyMonths?.message}
          />

          <FormSelectAny
            label="Power Source *"
            options={powerSourceOptions}
            {...register('powerSource')}
            error={errors.powerSource?.message}
          />

          <FormInputAny
            label="Connectivity"
            placeholder="Bluetooth, Wi-Fi, USB-C, NFC"
            {...register('connectivity')}
            error={errors.connectivity?.message}
          />

          <FormInputAny
            label="Replacement Policy *"
            placeholder="7 days replacement"
            {...register('replacementPolicy')}
            error={errors.replacementPolicy?.message}
          />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Add key specs, compatibility, in-box items, and usage guidance..."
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

export default AddElectronicsProductPage;
