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

const internationalImporterProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  importCategory: z.string().min(1, 'Please select import category'),
  productCategory: z.string().min(2, 'Product category is required'),
  brand: z.string().min(2, 'Brand is required'),
  countryOfOrigin: z.string().min(2, 'Country of origin is required'),
  sourceSupplierName: z.string().min(2, 'Source supplier name is required'),
  sourcePort: z.string().min(2, 'Source port is required'),
  destinationPort: z.string().min(2, 'Destination port is required'),
  incoterm: z.string().min(1, 'Please select incoterm'),
  shippingMode: z.string().min(1, 'Please select shipping mode'),
  containerType: z.string().min(1, 'Please select container type'),
  transitTimeDays: z.number().int().min(1, 'Transit time must be at least 1 day'),
  hsCode: z.string().min(4, 'HS code is required'),
  customsDutyPercent: z.number().min(0, 'Customs duty cannot be negative'),
  importComplianceType: z.string().min(1, 'Please select import compliance type'),
  certificationRequired: z.string().min(2, 'Certification details are required'),
  moqUnits: z.number().int().min(1, 'MOQ units must be at least 1').optional(),
  leadTimeDays: z.number().int().min(1, 'Lead time must be at least 1 day').optional(),
  landedCostPerUnit: z.number().min(0, 'Landed cost cannot be negative').optional(),
  importPricePerUnit: z.number().min(0.01, 'Import price must be greater than 0').optional(),
  sellingPrice: z.number().min(0.01, 'Selling price must be greater than 0').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  stockUnits: z.number().int().min(0, 'Stock units cannot be negative').optional(),
  reorderPointUnits: z.number().int().min(0, 'Reorder point cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddInternationalImporterProductPageProps {
  editPayload?: any;
}

const importCategoryOptions = [
  { value: 'consumer_goods', label: 'Consumer Goods' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'industrial_items', label: 'Industrial Items' },
  { value: 'food_beverage', label: 'Food & Beverage' },
  { value: 'cosmetics_personal_care', label: 'Cosmetics & Personal Care' },
  { value: 'auto_parts', label: 'Auto Parts' }
];

const incotermOptions = [
  { value: 'exw', label: 'EXW' },
  { value: 'fob', label: 'FOB' },
  { value: 'cif', label: 'CIF' },
  { value: 'cfr', label: 'CFR' },
  { value: 'ddp', label: 'DDP' }
];

const shippingModeOptions = [
  { value: 'sea_freight', label: 'Sea Freight' },
  { value: 'air_freight', label: 'Air Freight' },
  { value: 'multimodal', label: 'Multimodal' }
];

const containerTypeOptions = [
  { value: 'lcl', label: 'LCL' },
  { value: 'fcl_20', label: 'FCL 20ft' },
  { value: 'fcl_40', label: 'FCL 40ft' },
  { value: 'air_cargo', label: 'Air Cargo' }
];

const importComplianceOptions = [
  { value: 'fssai', label: 'FSSAI' },
  { value: 'bis', label: 'BIS' },
  { value: 'wpc', label: 'WPC' },
  { value: 'cdsco', label: 'CDSCO' },
  { value: 'other', label: 'Other Regulatory' }
];

const taxClassOptions = [
  { value: 'gst_0', label: 'GST 0%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_28', label: 'GST 28%' }
];

const AddInternationalImporterProductPage: React.FC<AddInternationalImporterProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(internationalImporterProductSchema),
    defaultValues: {
      importCategory: '',
      incoterm: '',
      shippingMode: '',
      containerType: '',
      transitTimeDays: 15,
      customsDutyPercent: 0,
      importComplianceType: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'import_export',
        sellerSubType: 'international_importer',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('International Importer Product Payload:', payload);
      toast.success('International importer product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add importer product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add International Importer Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Importer / Exporter • Subcategory: International Importer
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
        <h2 className="text-lg font-semibold text-gray-900">Import & Product Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Import Category *" options={importCategoryOptions} {...register('importCategory')} error={errors.importCategory?.message} />
          <FormInput label="Product Category *" {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormInput label="Country of Origin *" {...register('countryOfOrigin')} error={errors.countryOfOrigin?.message} />
          <FormInput label="Source Supplier Name *" {...register('sourceSupplierName')} error={errors.sourceSupplierName?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Shipping & Customs</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Source Port *" {...register('sourcePort')} error={errors.sourcePort?.message} />
          <FormInput label="Destination Port *" {...register('destinationPort')} error={errors.destinationPort?.message} />
          <FormSelect label="Incoterm *" options={incotermOptions} {...register('incoterm')} error={errors.incoterm?.message} />
          <FormSelect label="Shipping Mode *" options={shippingModeOptions} {...register('shippingMode')} error={errors.shippingMode?.message} />
          <FormSelect label="Container Type *" options={containerTypeOptions} {...register('containerType')} error={errors.containerType?.message} />
          <FormInput type="number" label="Transit Time (Days) *" {...register('transitTimeDays', { valueAsNumber: true })} error={errors.transitTimeDays?.message} />
          <FormInput label="HS Code *" {...register('hsCode')} error={errors.hsCode?.message} />
          <FormInput type="number" step="0.01" label="Customs Duty (%)" {...register('customsDutyPercent', { valueAsNumber: true })} error={errors.customsDutyPercent?.message} />
          <FormSelect label="Import Compliance Type *" options={importComplianceOptions} {...register('importComplianceType')} error={errors.importComplianceType?.message} />
          <FormInput label="Certification Required *" placeholder="e.g. BIS CRS, CE" {...register('certificationRequired')} error={errors.certificationRequired?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture complete import details: origin sourcing, customs process, certification risk, landed-cost assumptions, and replenishment strategy..."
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

export default AddInternationalImporterProductPage;
