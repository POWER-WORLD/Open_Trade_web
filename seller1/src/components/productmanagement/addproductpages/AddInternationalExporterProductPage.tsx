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

const internationalExporterProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  exportCategory: z.string().min(1, 'Please select export category'),
  productCategory: z.string().min(2, 'Product category is required'),
  brand: z.string().min(2, 'Brand is required'),
  countryOfOrigin: z.string().min(2, 'Country of origin is required'),
  destinationCountry: z.string().min(2, 'Destination country is required'),
  destinationPort: z.string().min(2, 'Destination port is required'),
  loadingPort: z.string().min(2, 'Loading port is required'),
  incoterm: z.string().min(1, 'Please select incoterm'),
  shippingMode: z.string().min(1, 'Please select shipping mode'),
  containerType: z.string().min(1, 'Please select container type'),
  transitTimeDays: z.number().int().min(1, 'Transit time must be at least 1 day'),
  hsCode: z.string().min(4, 'HS code is required'),
  exportComplianceType: z.string().min(1, 'Please select export compliance type'),
  certificateType: z.string().min(2, 'Certificate type is required'),
  exportLicenseRef: z.string().min(3, 'Export license reference is required'),
  moqUnits: z.number().int().min(1, 'MOQ units must be at least 1').optional(),
  leadTimeDays: z.number().int().min(1, 'Lead time must be at least 1 day').optional(),
  exFactoryPrice: z.number().min(0, 'Ex-factory price cannot be negative').optional(),
  exportPricePerUnit: z.number().min(0.01, 'Export price must be greater than 0').optional(),
  fobPricePerUnit: z.number().min(0.01, 'FOB price must be greater than 0').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  stockUnits: z.number().int().min(0, 'Stock units cannot be negative').optional(),
  reorderPointUnits: z.number().int().min(0, 'Reorder point cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddInternationalExporterProductPageProps {
  editPayload?: any;
}

const exportCategoryOptions = [
  { value: 'consumer_goods', label: 'Consumer Goods' },
  { value: 'food_beverage', label: 'Food & Beverage' },
  { value: 'textiles', label: 'Textiles' },
  { value: 'industrial_products', label: 'Industrial Products' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'handicrafts', label: 'Handicrafts' }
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

const exportComplianceOptions = [
  { value: 'dgft', label: 'DGFT Compliance' },
  { value: 'phytosanitary', label: 'Phytosanitary Compliance' },
  { value: 'fda', label: 'FDA/Equivalent Compliance' },
  { value: 'ce_marking', label: 'CE Marking' },
  { value: 'country_specific', label: 'Country-specific Compliance' }
];

const taxClassOptions = [
  { value: 'zero_rated', label: 'Zero Rated Export' },
  { value: 'lut_bond', label: 'LUT / Bond Export' },
  { value: 'igst_paid', label: 'IGST Paid Export' }
];

const AddInternationalExporterProductPage: React.FC<AddInternationalExporterProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(internationalExporterProductSchema),
    defaultValues: {
      exportCategory: '',
      incoterm: '',
      shippingMode: '',
      containerType: '',
      transitTimeDays: 18,
      exportComplianceType: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'import_export',
        sellerSubType: 'international_exporter',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('International Exporter Product Payload:', payload);
      toast.success('International exporter product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add exporter product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add International Exporter Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Importer / Exporter • Subcategory: International Exporter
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
        <h2 className="text-lg font-semibold text-gray-900">Export & Product Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Export Category *" options={exportCategoryOptions} {...register('exportCategory')} error={errors.exportCategory?.message} />
          <FormInput label="Product Category *" {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormInput label="Country of Origin *" {...register('countryOfOrigin')} error={errors.countryOfOrigin?.message} />
          <FormInput label="Destination Country *" {...register('destinationCountry')} error={errors.destinationCountry?.message} />
          <FormInput label="Loading Port *" {...register('loadingPort')} error={errors.loadingPort?.message} />
          <FormInput label="Destination Port *" {...register('destinationPort')} error={errors.destinationPort?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Shipment & Documentation</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormSelect label="Incoterm *" options={incotermOptions} {...register('incoterm')} error={errors.incoterm?.message} />
          <FormSelect label="Shipping Mode *" options={shippingModeOptions} {...register('shippingMode')} error={errors.shippingMode?.message} />
          <FormSelect label="Container Type *" options={containerTypeOptions} {...register('containerType')} error={errors.containerType?.message} />
          <FormInput type="number" label="Transit Time (Days) *" {...register('transitTimeDays', { valueAsNumber: true })} error={errors.transitTimeDays?.message} />
          <FormInput label="HS Code *" {...register('hsCode')} error={errors.hsCode?.message} />
          <FormSelect label="Export Compliance Type *" options={exportComplianceOptions} {...register('exportComplianceType')} error={errors.exportComplianceType?.message} />
          <FormInput label="Certificate Type *" placeholder="e.g. COO, Phytosanitary" {...register('certificateType')} error={errors.certificateType?.message} />
          <FormInput label="Export License Reference *" {...register('exportLicenseRef')} error={errors.exportLicenseRef?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture complete export details: target-market compliance, documentation flow, shipment constraints, pricing assumptions, and delivery commitments..."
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

export default AddInternationalExporterProductPage;
