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

const customManufacturingProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  manufacturingDomain: z.string().min(1, 'Please select manufacturing domain'),
  productCategory: z.string().min(2, 'Product category is required'),
  clientIndustry: z.string().min(2, 'Client industry is required'),
  materialSpec: z.string().min(3, 'Material specification is required'),
  processType: z.string().min(1, 'Please select process type'),
  toleranceLevel: z.string().min(2, 'Tolerance level is required'),
  finishType: z.string().min(2, 'Finish type is required'),
  toolingRequired: z.string().min(1, 'Please select tooling requirement'),
  prototypeAvailable: z.string().min(1, 'Please select prototype availability'),
  sampleLeadTimeDays: z.number().int().min(1, 'Sample lead time must be at least 1 day'),
  massProductionLeadTimeDays: z.number().int().min(1, 'Production lead time must be at least 1 day'),
  minBatchQty: z.number().int().min(1, 'Minimum batch quantity must be at least 1'),
  monthlyCapacity: z.number().int().min(1, 'Monthly capacity must be at least 1'),
  qualityStandard: z.string().min(1, 'Please select quality standard').optional(),
  complianceStandard: z.string().min(1, 'Please select compliance standard').optional(),
  packagingType: z.string().min(1, 'Please select packaging type').optional(),
  incoterm: z.string().min(1, 'Please select incoterm').optional(),
  exFactoryPrice: z.number().min(0, 'Ex-factory price cannot be negative'),
  quotedUnitPrice: z.number().min(0.01, 'Quoted unit price must be greater than 0'),
  developmentCost: z.number().min(0, 'Development cost cannot be negative'),
  stock: z.number().int().min(0, 'Stock cannot be negative'),
  description: z.string().min(20, 'Description must be at least 20 characters')
}).refine((data) => data.quotedUnitPrice >= data.exFactoryPrice, {
  path: ['quotedUnitPrice'],
  message: 'Quoted price should be greater than or equal to ex-factory price'
});

interface AddCustomManufacturingProductPageProps {
  editPayload?: any;
}

const manufacturingDomainOptions = [
  { value: 'metal_fabrication', label: 'Metal Fabrication' },
  { value: 'plastic_molding', label: 'Plastic Molding' },
  { value: 'electronics_assembly', label: 'Electronics Assembly' },
  { value: 'textile_garment', label: 'Textile & Garment' },
  { value: 'wood_engineering', label: 'Wood Engineering' },
  { value: 'mixed_domain', label: 'Mixed Domain' }
];

const processTypeOptions = [
  { value: 'oem', label: 'OEM Production' },
  { value: 'odm', label: 'ODM Production' },
  { value: 'job_work', label: 'Job Work' },
  { value: 'contract_manufacturing', label: 'Contract Manufacturing' }
];

const toolingRequiredOptions = [
  { value: 'yes_customer_provided', label: 'Yes (Customer Provided)' },
  { value: 'yes_manufacturer_provided', label: 'Yes (Manufacturer Provided)' },
  { value: 'no', label: 'No' }
];

const prototypeAvailableOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'on_request', label: 'On Request' },
  { value: 'no', label: 'No' }
];

const qualityStandardOptions = [
  { value: 'iso_9001', label: 'ISO 9001' },
  { value: 'iso_13485', label: 'ISO 13485' },
  { value: 'iATF_16949', label: 'IATF 16949' },
  { value: 'internal_standard', label: 'Internal Standard' }
];

const complianceStandardOptions = [
  { value: 'rohs', label: 'RoHS' },
  { value: 'reach', label: 'REACH' },
  { value: 'ce', label: 'CE' },
  { value: 'bis', label: 'BIS' },
  { value: 'customer_spec', label: 'Customer Specific' }
];

const packagingTypeOptions = [
  { value: 'standard_export', label: 'Standard Export Packaging' },
  { value: 'industrial_bulk', label: 'Industrial Bulk Packaging' },
  { value: 'custom_branding', label: 'Custom Branded Packaging' },
  { value: 'anti_static', label: 'Anti-static / Protective Packaging' }
];

const incotermOptions = [
  { value: 'exw', label: 'EXW' },
  { value: 'fob', label: 'FOB' },
  { value: 'cif', label: 'CIF' },
  { value: 'ddp', label: 'DDP' }
];

const AddCustomManufacturingProductPage: React.FC<AddCustomManufacturingProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(customManufacturingProductSchema),
    defaultValues: {
      manufacturingDomain: '',
      processType: '',
      toolingRequired: '',
      prototypeAvailable: '',
      sampleLeadTimeDays: 7,
      massProductionLeadTimeDays: 21,
      minBatchQty: 100,
      monthlyCapacity: 1000,
      exFactoryPrice: 0,
      quotedUnitPrice: 0,
      developmentCost: 0,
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
        sellerSubType: 'custom_manufacturing',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Custom Manufacturing Payload:', payload);
      toast.success('Custom manufacturing product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add custom manufacturing product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Custom Manufacturing Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Manufacturer • Subcategory: Custom / OEM Manufacturing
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
        <h2 className="text-lg font-semibold text-gray-900">Custom Project Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Manufacturing Domain *" options={manufacturingDomainOptions} {...register('manufacturingDomain')} error={errors.manufacturingDomain?.message} />
          <FormInput label="Product Category *" {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Client Industry *" placeholder="e.g. Automotive, Medical" {...register('clientIndustry')} error={errors.clientIndustry?.message} />
          <FormSelect label="Process Type *" options={processTypeOptions} {...register('processType')} error={errors.processType?.message} />
          <FormInput label="Material Specification *" placeholder="e.g. ABS+PC, SS304" {...register('materialSpec')} error={errors.materialSpec?.message} />
          <FormInput label="Tolerance Level *" placeholder="e.g. ±0.05 mm" {...register('toleranceLevel')} error={errors.toleranceLevel?.message} />
          <FormInput label="Finish Type *" placeholder="e.g. Powder Coated" {...register('finishType')} error={errors.finishType?.message} />
          <FormSelect label="Tooling Required *" options={toolingRequiredOptions} {...register('toolingRequired')} error={errors.toolingRequired?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Production Planning</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormSelect label="Prototype Availability *" options={prototypeAvailableOptions} {...register('prototypeAvailable')} error={errors.prototypeAvailable?.message} />
          <FormInput type="number" label="Sample Lead Time (Days) *" {...register('sampleLeadTimeDays', { valueAsNumber: true })} error={errors.sampleLeadTimeDays?.message} />
          <FormInput type="number" label="Mass Production Lead Time (Days) *" {...register('massProductionLeadTimeDays', { valueAsNumber: true })} error={errors.massProductionLeadTimeDays?.message} />
          <FormInput type="number" label="Minimum Batch Qty *" {...register('minBatchQty', { valueAsNumber: true })} error={errors.minBatchQty?.message} />
          <FormInput type="number" label="Monthly Capacity *" {...register('monthlyCapacity', { valueAsNumber: true })} error={errors.monthlyCapacity?.message} />
          <FormInput type="number" label="Available Stock" {...register('stock', { valueAsNumber: true })} error={errors.stock?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Commercial Terms</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput type="number" step="0.01" label="Ex-factory Price" {...register('exFactoryPrice', { valueAsNumber: true })} error={errors.exFactoryPrice?.message} />
          <FormInput type="number" step="0.01" label="Quoted Unit Price *" {...register('quotedUnitPrice', { valueAsNumber: true })} error={errors.quotedUnitPrice?.message} />
          <FormInput type="number" step="0.01" label="Development Cost" {...register('developmentCost', { valueAsNumber: true })} error={errors.developmentCost?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture full technical brief: manufacturing process, QA checkpoints, tooling notes, production timeline, and delivery expectations..."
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

export default AddCustomManufacturingProductPage;
