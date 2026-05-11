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

const domesticDropshipperProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  dropshipCategory: z.string().min(1, 'Please select dropship category'),
  productCategory: z.string().min(2, 'Product category is required'),
  brand: z.string().min(2, 'Brand is required'),
  supplierName: z.string().min(2, 'Supplier name is required'),
  supplierType: z.string().min(1, 'Please select supplier type'),
  supplierLocation: z.string().min(2, 'Supplier location is required'),
  serviceableZones: z.string().min(2, 'Serviceable zones are required'),
  inventorySyncMode: z.string().min(1, 'Please select inventory sync mode'),
  orderSyncFrequency: z.string().min(1, 'Please select order sync frequency'),
  processingTimeHours: z.number().int().min(1, 'Processing time must be at least 1 hour'),
  dispatchSlaDays: z.number().int().min(1, 'Dispatch SLA must be at least 1 day'),
  courierPartnerType: z.string().min(1, 'Please select courier partner type'),
  codAvailable: z.string().min(1, 'Please select COD availability'),
  returnPolicyDays: z.number().int().min(0, 'Return policy days cannot be negative'),
  returnToOriginFlow: z.string().min(1, 'Please select RTO flow'),
  qualityCheckMode: z.string().min(1, 'Please select quality check mode'),
  sourceCostPerUnit: z.number().min(0, 'Source cost cannot be negative').optional(),
  platformFeePerUnit: z.number().min(0, 'Platform fee cannot be negative').optional(),
  shippingCostPerUnit: z.number().min(0, 'Shipping cost cannot be negative').optional(),
  sellingPrice: z.number().min(0.01, 'Selling price must be greater than 0').optional(),
  mrp: z.number().min(0.01, 'MRP must be greater than 0').optional(),
  supplierSku: z.string().min(3, 'Supplier SKU is required'),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  virtualStockUnits: z.number().int().min(0, 'Virtual stock cannot be negative').optional(),
  reorderBufferUnits: z.number().int().min(0, 'Reorder buffer cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddDomesticDropshipperProductPageProps {
  editPayload?: any;
}

const dropshipCategoryOptions = [
  { value: 'fashion_accessories', label: 'Fashion Accessories' },
  { value: 'home_decor', label: 'Home Decor' },
  { value: 'beauty_personal_care', label: 'Beauty & Personal Care' },
  { value: 'gadgets', label: 'Gadgets' },
  { value: 'lifestyle_products', label: 'Lifestyle Products' },
  { value: 'general_merchandise', label: 'General Merchandise' }
];

const supplierTypeOptions = [
  { value: 'wholesaler', label: 'Wholesaler' },
  { value: 'brand_authorized_supplier', label: 'Brand Authorized Supplier' },
  { value: 'aggregator', label: 'Dropship Aggregator' },
  { value: 'manufacturer_direct', label: 'Manufacturer Direct' }
];

const inventorySyncOptions = [
  { value: 'api_realtime', label: 'API Realtime Sync' },
  { value: 'scheduled_batch', label: 'Scheduled Batch Sync' },
  { value: 'manual_upload', label: 'Manual Upload' }
];

const orderSyncFrequencyOptions = [
  { value: 'realtime', label: 'Realtime' },
  { value: 'every_15_minutes', label: 'Every 15 Minutes' },
  { value: 'hourly', label: 'Hourly' },
  { value: 'twice_daily', label: 'Twice Daily' }
];

const courierPartnerTypeOptions = [
  { value: 'supplier_managed', label: 'Supplier Managed Courier' },
  { value: 'platform_integrated', label: 'Platform Integrated Courier' },
  { value: 'hybrid', label: 'Hybrid Courier Model' }
];

const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const rtoFlowOptions = [
  { value: 'return_to_supplier', label: 'Return to Supplier' },
  { value: 'return_to_partner_warehouse', label: 'Return to Partner Warehouse' },
  { value: 'dispose_policy_based', label: 'Dispose Policy-based' }
];

const qualityCheckOptions = [
  { value: 'supplier_qc', label: 'Supplier QC' },
  { value: 'third_party_qc', label: 'Third-party QC' },
  { value: 'hybrid_qc', label: 'Hybrid QC' }
];

const AddDomesticDropshipperProductPage: React.FC<AddDomesticDropshipperProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(domesticDropshipperProductSchema),
    defaultValues: {
      dropshipCategory: '',
      supplierType: '',
      inventorySyncMode: '',
      orderSyncFrequency: '',
      processingTimeHours: 12,
      dispatchSlaDays: 2,
      courierPartnerType: '',
      codAvailable: 'yes',
      returnPolicyDays: 7,
      returnToOriginFlow: '',
      qualityCheckMode: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'dropshipper',
        sellerSubType: 'domestic_dropshipper',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Domestic Dropshipper Product Payload:', payload);
      toast.success('Domestic dropshipper product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add domestic dropshipper product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Domestic Dropshipper Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Dropshipper • Subcategory: Domestic Dropshipper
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
        <h2 className="text-lg font-semibold text-gray-900">Product & Supplier Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Dropship Category *" options={dropshipCategoryOptions} {...register('dropshipCategory')} error={errors.dropshipCategory?.message} />
          <FormInput label="Product Category *" {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormInput label="Supplier Name *" {...register('supplierName')} error={errors.supplierName?.message} />
          <FormSelect label="Supplier Type *" options={supplierTypeOptions} {...register('supplierType')} error={errors.supplierType?.message} />
          <FormInput label="Supplier Location *" {...register('supplierLocation')} error={errors.supplierLocation?.message} />
          <FormInput label="Serviceable Zones *" placeholder="e.g. North, West India" {...register('serviceableZones')} error={errors.serviceableZones?.message} />
          <FormInput label="Supplier SKU *" {...register('supplierSku')} error={errors.supplierSku?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Sync, Dispatch & Returns Workflow</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormSelect label="Inventory Sync Mode *" options={inventorySyncOptions} {...register('inventorySyncMode')} error={errors.inventorySyncMode?.message} />
          <FormSelect label="Order Sync Frequency *" options={orderSyncFrequencyOptions} {...register('orderSyncFrequency')} error={errors.orderSyncFrequency?.message} />
          <FormInput type="number" label="Processing Time (Hours) *" {...register('processingTimeHours', { valueAsNumber: true })} error={errors.processingTimeHours?.message} />
          <FormInput type="number" label="Dispatch SLA (Days) *" {...register('dispatchSlaDays', { valueAsNumber: true })} error={errors.dispatchSlaDays?.message} />
          <FormSelect label="Courier Partner Type *" options={courierPartnerTypeOptions} {...register('courierPartnerType')} error={errors.courierPartnerType?.message} />
          <FormSelect label="COD Available *" options={yesNoOptions} {...register('codAvailable')} error={errors.codAvailable?.message} />
          <FormInput type="number" label="Return Policy (Days)" {...register('returnPolicyDays', { valueAsNumber: true })} error={errors.returnPolicyDays?.message} />
          <FormSelect label="RTO Flow *" options={rtoFlowOptions} {...register('returnToOriginFlow')} error={errors.returnToOriginFlow?.message} />
          <FormSelect label="Quality Check Mode *" options={qualityCheckOptions} {...register('qualityCheckMode')} error={errors.qualityCheckMode?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture complete domestic dropshipping details: supplier reliability, sync and dispatch workflow, return handling logic, cost model, and service promise..."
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

export default AddDomesticDropshipperProductPage;
