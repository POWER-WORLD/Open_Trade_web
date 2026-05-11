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

const industrialManufacturingSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  industrialCategory: z.string().min(1, 'Please select industrial category'),
  machineType: z.string().min(2, 'Machine/component type is required'),
  modelNumber: z.string().min(2, 'Model number is required'),
  manufacturerBrand: z.string().min(2, 'Manufacturer brand is required'),
  applicationIndustry: z.string().min(2, 'Application industry is required'),
  materialGrade: z.string().min(2, 'Material grade is required'),
  dimensions: z.string().min(3, 'Dimensions are required'),
  weight: z.string().min(1, 'Weight is required'),
  powerRequirement: z.string().min(2, 'Power requirement is required'),
  operatingCapacity: z.string().min(2, 'Operating capacity is required'),
  toleranceLevel: z.string().min(1, 'Tolerance level is required'),
  qualityStandard: z.string().min(1, 'Please select quality standard').optional(),
  complianceCertification: z.string().min(1, 'Please select compliance certification').optional(),
  warrantyMonths: z.number().int().min(0, 'Warranty months cannot be negative').optional(),
  leadTimeDays: z.number().int().min(1, 'Lead time must be at least 1 day').optional(),
  productionCapacityPerMonth: z.number().int().min(1, 'Production capacity must be at least 1').optional(),
  moq: z.number().int().min(1, 'MOQ must be at least 1').optional(),
  hsnCode: z.string().min(4, 'HSN code is required').optional(),
  exFactoryPrice: z.number().min(0, 'Ex-factory price cannot be negative'),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0'),
  installationSupport: z.string().min(1, 'Please select installation support').optional(),
  afterSalesSupport: z.string().min(1, 'Please select after-sales support').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative'),
  description: z.string().min(20, 'Description must be at least 20 characters')
}).refine((data) => data.sellingPrice >= data.exFactoryPrice, {
  path: ['sellingPrice'],
  message: 'Selling price should be greater than or equal to ex-factory price'
});

interface AddIndustrialManufacturingProductPageProps {
  editPayload?: any;
}

const industrialCategoryOptions = [
  { value: 'machinery', label: 'Industrial Machinery' },
  { value: 'electrical_systems', label: 'Electrical Systems' },
  { value: 'automation', label: 'Automation Equipment' },
  { value: 'fabrication_tools', label: 'Fabrication Tools' },
  { value: 'construction_equipment', label: 'Construction Equipment' },
  { value: 'process_equipment', label: 'Process Equipment' }
];

const qualityStandardOptions = [
  { value: 'iso_9001', label: 'ISO 9001' },
  { value: 'iso_14001', label: 'ISO 14001' },
  { value: 'iso_45001', label: 'ISO 45001' },
  { value: 'astm', label: 'ASTM' },
  { value: 'din', label: 'DIN' },
  { value: 'internal_standard', label: 'Internal Standard' }
];

const complianceCertificationOptions = [
  { value: 'ce', label: 'CE' },
  { value: 'bis', label: 'BIS' },
  { value: 'rohs', label: 'RoHS' },
  { value: 'ul', label: 'UL' },
  { value: 'none', label: 'Not Applicable' }
];

const supportOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'optional_paid', label: 'Optional (Paid)' }
];

const AddIndustrialManufacturingProductPage: React.FC<AddIndustrialManufacturingProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(industrialManufacturingSchema),
    defaultValues: {
      industrialCategory: '',
      exFactoryPrice: 0,
      sellingPrice: 0,
      stock: 0,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'manufacturer',
        sellerSubType: 'industrial',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Industrial Manufacturing Product Payload:', payload);
      toast.success('Industrial manufacturing product added successfully');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Industrial Manufacturing Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Manufacturer • Subcategory: Industrial Manufacturing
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
        <h2 className="text-lg font-semibold text-gray-900">Technical Specification</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormInput label="Manufacturer Brand *" {...register('manufacturerBrand')} error={errors.manufacturerBrand?.message} />
          <FormSelect label="Industrial Category *" options={industrialCategoryOptions} {...register('industrialCategory')} error={errors.industrialCategory?.message} />
          <FormInput label="Machine/Component Type *" {...register('machineType')} error={errors.machineType?.message} />
          <FormInput label="Model Number *" {...register('modelNumber')} error={errors.modelNumber?.message} />
          <FormInput label="Application Industry *" placeholder="e.g. Automotive, Pharma" {...register('applicationIndustry')} error={errors.applicationIndustry?.message} />
          <FormInput label="Material Grade *" placeholder="e.g. SS304, EN8" {...register('materialGrade')} error={errors.materialGrade?.message} />
          <FormInput label="Dimensions *" placeholder="e.g. 1200x800x600 mm" {...register('dimensions')} error={errors.dimensions?.message} />
          <FormInput label="Weight *" placeholder="e.g. 250 kg" {...register('weight')} error={errors.weight?.message} />
          <FormInput label="Power Requirement *" placeholder="e.g. 3-phase, 415V" {...register('powerRequirement')} error={errors.powerRequirement?.message} />
          <FormInput label="Operating Capacity *" placeholder="e.g. 500 units/hour" {...register('operatingCapacity')} error={errors.operatingCapacity?.message} />
          <FormInput label="Tolerance Level *" placeholder="e.g. ±0.01 mm" {...register('toleranceLevel')} error={errors.toleranceLevel?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Commercial Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <FormInput type="number" label="Ex-factory Price" step="0.01" {...register('exFactoryPrice', { valueAsNumber: true })} error={errors.exFactoryPrice?.message} />
          <FormInput type="number" label="Selling Price *" step="0.01" {...register('sellingPrice', { valueAsNumber: true })} error={errors.sellingPrice?.message} />
          <FormInput type="number" label="Stock *" {...register('stock', { valueAsNumber: true })} error={errors.stock?.message} />
          <FormInput label="Barcode / Internal Code" {...register('barcode')} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={180}
          placeholder="Add complete technical notes, operating conditions, service commitments, and delivery terms..."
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

export default AddIndustrialManufacturingProductPage;
