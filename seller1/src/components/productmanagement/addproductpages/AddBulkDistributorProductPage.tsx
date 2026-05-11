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

const bulkDistributorProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  distributionCategory: z.string().min(1, 'Please select distribution category'),
  brand: z.string().min(2, 'Brand is required'),
  supplierType: z.string().min(1, 'Please select supplier type'),
  sourceRegion: z.string().min(2, 'Source region is required'),
  warehouseLocation: z.string().min(2, 'Warehouse location is required'),
  packSize: z.string().min(2, 'Pack size is required'),
  unitsPerCase: z.number().int().min(1, 'Units per case must be at least 1'),
  palletConfig: z.string().min(2, 'Pallet configuration is required'),
  moqCases: z.number().int().min(1, 'MOQ in cases must be at least 1'),
  leadTimeDays: z.number().int().min(1, 'Lead time must be at least 1 day'),
  fulfillmentMode: z.string().min(1, 'Please select fulfillment mode'),
  paymentTerms: z.string().min(1, 'Please select payment terms'),
  creditDays: z.number().int().min(0, 'Credit days cannot be negative'),
  taxClass: z.string().min(1, 'Please select tax class'),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  costPerUnit: z.number().min(0, 'Cost per unit cannot be negative'),
  wholesalePrice: z.number().min(0.01, 'Wholesale price must be greater than 0'),
  mrp: z.number().min(0.01, 'MRP must be greater than 0'),
  availableCases: z.number().int().min(0, 'Available cases cannot be negative').optional(),
  reorderThresholdCases: z.number().int().min(0, 'Reorder threshold cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
}).refine((data) => data.wholesalePrice >= data.costPerUnit, {
  path: ['wholesalePrice'],
  message: 'Wholesale price should be greater than or equal to cost per unit'
}).refine((data) => data.mrp >= data.wholesalePrice, {
  path: ['mrp'],
  message: 'MRP should be greater than or equal to wholesale price'
});

interface AddBulkDistributorProductPageProps {
  editPayload?: any;
}

const distributionCategoryOptions = [
  { value: 'fmcg', label: 'FMCG' },
  { value: 'grocery', label: 'Grocery & Staples' },
  { value: 'personal_care', label: 'Personal Care' },
  { value: 'household', label: 'Household Supplies' },
  { value: 'beverages', label: 'Beverages' },
  { value: 'pharma_otc', label: 'Pharma / OTC' }
];

const supplierTypeOptions = [
  { value: 'manufacturer_direct', label: 'Manufacturer Direct' },
  { value: 'authorized_stockist', label: 'Authorized Stockist' },
  { value: 'importer', label: 'Importer' },
  { value: 'mixed_supply', label: 'Mixed Supply' }
];

const fulfillmentModeOptions = [
  { value: 'ex_warehouse', label: 'Ex-Warehouse Pickup' },
  { value: 'delivered_local', label: 'Delivered (Local)' },
  { value: 'delivered_regional', label: 'Delivered (Regional)' },
  { value: 'hybrid', label: 'Hybrid Fulfillment' }
];

const paymentTermsOptions = [
  { value: 'advance', label: 'Advance Payment' },
  { value: 'partial_advance', label: 'Partial Advance' },
  { value: 'net_7', label: 'Net 7' },
  { value: 'net_15', label: 'Net 15' },
  { value: 'net_30', label: 'Net 30' }
];

const taxClassOptions = [
  { value: 'gst_0', label: 'GST 0%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_28', label: 'GST 28%' }
];

const AddBulkDistributorProductPage: React.FC<AddBulkDistributorProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(bulkDistributorProductSchema),
    defaultValues: {
      distributionCategory: '',
      supplierType: '',
      unitsPerCase: 1,
      moqCases: 10,
      leadTimeDays: 3,
      fulfillmentMode: '',
      paymentTerms: '',
      creditDays: 0,
      taxClass: '',
      costPerUnit: 0,
      wholesalePrice: 0,
      mrp: 0,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'wholesaler',
        sellerSubType: 'bulk_distributor',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Bulk Distributor Product Payload:', payload);
      toast.success('Bulk distributor product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add bulk distributor product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Bulk Distributor Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Wholesaler • Subcategory: Bulk Distributor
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
        <h2 className="text-lg font-semibold text-gray-900">Distribution Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Distribution Category *" options={distributionCategoryOptions} {...register('distributionCategory')} error={errors.distributionCategory?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormSelect label="Supplier Type *" options={supplierTypeOptions} {...register('supplierType')} error={errors.supplierType?.message} />
          <FormInput label="Source Region *" {...register('sourceRegion')} error={errors.sourceRegion?.message} />
          <FormInput label="Warehouse Location *" {...register('warehouseLocation')} error={errors.warehouseLocation?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Bulk Packaging & Fulfillment</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Pack Size *" placeholder="e.g. 1L bottle / 5kg bag" {...register('packSize')} error={errors.packSize?.message} />
          <FormInput type="number" label="Units Per Case *" {...register('unitsPerCase', { valueAsNumber: true })} error={errors.unitsPerCase?.message} />
          <FormInput label="Pallet Configuration *" placeholder="e.g. 40 cases per pallet" {...register('palletConfig')} error={errors.palletConfig?.message} />
          <FormInput type="number" label="MOQ (Cases) *" {...register('moqCases', { valueAsNumber: true })} error={errors.moqCases?.message} />
          <FormInput type="number" label="Lead Time (Days) *" {...register('leadTimeDays', { valueAsNumber: true })} error={errors.leadTimeDays?.message} />
          <FormSelect label="Fulfillment Mode *" options={fulfillmentModeOptions} {...register('fulfillmentMode')} error={errors.fulfillmentMode?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Commercial Terms</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormSelect label="Payment Terms *" options={paymentTermsOptions} {...register('paymentTerms')} error={errors.paymentTerms?.message} />
          <FormInput type="number" label="Credit Days" {...register('creditDays', { valueAsNumber: true })} error={errors.creditDays?.message} />
          <FormSelect label="Tax Class *" options={taxClassOptions} {...register('taxClass')} error={errors.taxClass?.message} />
          <FormInput type="number" step="0.01" label="Cost Per Unit" {...register('costPerUnit', { valueAsNumber: true })} error={errors.costPerUnit?.message} />
          <FormInput type="number" step="0.01" label="Wholesale Price *" {...register('wholesalePrice', { valueAsNumber: true })} error={errors.wholesalePrice?.message} />
          <FormInput type="number" step="0.01" label="MRP *" {...register('mrp', { valueAsNumber: true })} error={errors.mrp?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Include distributor-level details: supply reliability, case/pallet handling, delivery coverage, payment expectations, and channel suitability..."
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

export default AddBulkDistributorProductPage;
