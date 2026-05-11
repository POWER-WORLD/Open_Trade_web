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

const consumerGoodsManufacturingSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  productCategory: z.string().min(1, 'Please select product category'),
  manufacturerBrand: z.string().min(2, 'Manufacturer brand is required'),
  modelOrVariant: z.string().min(2, 'Model/variant is required'),
  plantLocation: z.string().min(2, 'Plant location is required'),
  productionLine: z.string().min(2, 'Production line is required'),
  batchNumber: z.string().min(3, 'Batch number is required').optional(),
  qcStandard: z.string().min(1, 'Please select QC standard').optional(),
  complianceType: z.string().min(1, 'Please select compliance type').optional(),
  shelfLifeMonths: z.number().int().min(0, 'Shelf life cannot be negative').optional(),
  packagingType: z.string().min(1, 'Please select packaging type').optional(),
  moq: z.number().int().min(1, 'MOQ must be at least 1').optional(),
  leadTimeDays: z.number().int().min(1, 'Lead time must be at least 1 day').optional(),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  exFactoryPrice: z.number().min(0, 'Ex-factory price cannot be negative').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

interface AddConsumerGoodsManufacturingProductPageProps {
  editPayload?: any;
}

const productCategoryOptions = [
  { value: 'home_care', label: 'Home Care' },
  { value: 'personal_care', label: 'Personal Care' },
  { value: 'packaged_food', label: 'Packaged Food' },
  { value: 'kitchen_essentials', label: 'Kitchen Essentials' },
  { value: 'baby_care', label: 'Baby Care' },
  { value: 'health_hygiene', label: 'Health & Hygiene' }
];

const qcStandardOptions = [
  { value: 'iso_9001', label: 'ISO 9001' },
  { value: 'gmp', label: 'GMP' },
  { value: 'haccp', label: 'HACCP' },
  { value: 'internal_qc', label: 'Internal QC Standard' }
];

const complianceTypeOptions = [
  { value: 'fssai', label: 'FSSAI' },
  { value: 'bis', label: 'BIS' },
  { value: 'ce', label: 'CE' },
  { value: 'rohs', label: 'RoHS' },
  { value: 'none', label: 'Not Applicable' }
];

const packagingTypeOptions = [
  { value: 'retail_pack', label: 'Retail Pack' },
  { value: 'bulk_pack', label: 'Bulk Pack' },
  { value: 'export_pack', label: 'Export Pack' },
  { value: 'eco_pack', label: 'Eco-friendly Pack' }
];

const AddConsumerGoodsManufacturingProductPage: React.FC<AddConsumerGoodsManufacturingProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(consumerGoodsManufacturingSchema),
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
        sellerType: 'manufacturer',
        sellerSubType: 'consumer_goods',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Consumer Goods Manufacturing Payload:', payload);
      toast.success('Consumer goods manufacturing product added successfully');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Consumer Goods Manufacturing Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Manufacturer • Subcategory: Consumer Goods Manufacturing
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
        <h2 className="text-lg font-semibold text-gray-900">Manufacturing Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormInput label="Manufacturer Brand *" {...register('manufacturerBrand')} error={errors.manufacturerBrand?.message} />
          <FormSelect label="Product Category *" options={productCategoryOptions} {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Model / Variant *" {...register('modelOrVariant')} error={errors.modelOrVariant?.message} />
          <FormInput label="Plant Location *" {...register('plantLocation')} error={errors.plantLocation?.message} />
          <FormInput label="Production Line *" {...register('productionLine')} error={errors.productionLine?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe production capability, quality controls, packaging details, and key product strengths..."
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

export default AddConsumerGoodsManufacturingProductPage;
