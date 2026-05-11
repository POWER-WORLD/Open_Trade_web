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

const multiSupplierDropshippingSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  dropshipCategory: z.string().min(1, 'Please select dropship category'),
  productCategory: z.string().min(2, 'Product category is required'),
  brand: z.string().min(2, 'Brand is required'),
  primarySupplierName: z.string().min(2, 'Primary supplier name is required'),
  secondarySupplierName: z.string().min(2, 'Secondary supplier name is required'),
  tertiarySupplierName: z.string().optional(),
  supplierCoverageModel: z.string().min(1, 'Please select supplier coverage model'),
  supplierPriorityRule: z.string().min(1, 'Please select supplier priority rule'),
  autoFallbackEnabled: z.string().min(1, 'Please select auto fallback setting'),
  inventoryMergeMode: z.string().min(1, 'Please select inventory merge mode'),
  syncFrequency: z.string().min(1, 'Please select sync frequency'),
  orderRoutingMode: z.string().min(1, 'Please select order routing mode'),
  splitShipmentAllowed: z.string().min(1, 'Please select split shipment setting'),
  processingTimeHours: z.number().int().min(1, 'Processing time must be at least 1 hour'),
  dispatchSlaDays: z.number().int().min(1, 'Dispatch SLA must be at least 1 day'),
  returnFlowMode: z.string().min(1, 'Please select return flow mode'),
  qualityCheckMode: z.string().min(1, 'Please select quality check mode'),
  sourceCostPrimary: z.number().min(0, 'Primary source cost cannot be negative').optional(),
  sourceCostSecondary: z.number().min(0, 'Secondary source cost cannot be negative').optional(),
  platformFeePerUnit: z.number().min(0, 'Platform fee cannot be negative').optional(),
  shippingCostPerUnit: z.number().min(0, 'Shipping cost cannot be negative').optional(),
  contingencyReservePerUnit: z.number().min(0, 'Contingency reserve cannot be negative').optional(),
  sellingPrice: z.number().min(0.01, 'Selling price must be greater than 0').optional(),
  mrp: z.number().min(0.01, 'MRP must be greater than 0').optional(),
  primarySupplierSku: z.string().min(3, 'Primary supplier SKU is required').optional(),
  secondarySupplierSku: z.string().min(3, 'Secondary supplier SKU is required').optional(),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  virtualStockUnits: z.number().int().min(0, 'Virtual stock cannot be negative').optional(),
  safetyBufferUnits: z.number().int().min(0, 'Safety buffer cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddMultiSupplierDropshippingProductPageProps {
  editPayload?: any;
}

const dropshipCategoryOptions = [
  { value: 'fashion_accessories', label: 'Fashion Accessories' },
  { value: 'home_living', label: 'Home & Living' },
  { value: 'beauty_personal_care', label: 'Beauty & Personal Care' },
  { value: 'electronics_gadgets', label: 'Electronics & Gadgets' },
  { value: 'lifestyle_products', label: 'Lifestyle Products' },
  { value: 'general_merchandise', label: 'General Merchandise' }
];

const supplierCoverageOptions = [
  { value: 'same_region_backup', label: 'Same Region with Backup' },
  { value: 'multi_region_coverage', label: 'Multi-region Coverage' },
  { value: 'category_specialized_suppliers', label: 'Category Specialized Suppliers' },
  { value: 'hybrid_network', label: 'Hybrid Supplier Network' }
];

const supplierPriorityOptions = [
  { value: 'lowest_cost_first', label: 'Lowest Cost First' },
  { value: 'fastest_sla_first', label: 'Fastest SLA First' },
  { value: 'inventory_weighted', label: 'Inventory Weighted' },
  { value: 'quality_score_weighted', label: 'Quality Score Weighted' }
];

const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const inventoryMergeOptions = [
  { value: 'aggregate_stock', label: 'Aggregate Supplier Stock' },
  { value: 'priority_stock_only', label: 'Priority Supplier Stock Only' },
  { value: 'dynamic_weighted_stock', label: 'Dynamic Weighted Stock' }
];

const syncFrequencyOptions = [
  { value: 'realtime', label: 'Realtime' },
  { value: 'every_10_minutes', label: 'Every 10 Minutes' },
  { value: 'every_30_minutes', label: 'Every 30 Minutes' },
  { value: 'hourly', label: 'Hourly' }
];

const orderRoutingOptions = [
  { value: 'auto_route', label: 'Auto Route by Rule' },
  { value: 'manual_override', label: 'Manual Override Allowed' },
  { value: 'geo_based_routing', label: 'Geo-based Routing' },
  { value: 'capacity_based_routing', label: 'Capacity-based Routing' }
];

const returnFlowOptions = [
  { value: 'return_to_allocated_supplier', label: 'Return to Allocated Supplier' },
  { value: 'central_return_hub', label: 'Central Return Hub' },
  { value: 'policy_based_refund', label: 'Policy-based Refund Flow' }
];

const qualityCheckOptions = [
  { value: 'supplier_qc', label: 'Supplier QC' },
  { value: 'third_party_qc', label: 'Third-party QC' },
  { value: 'sample_audit_qc', label: 'Sample Audit QC' },
  { value: 'hybrid_qc', label: 'Hybrid QC' }
];

const AddMultiSupplierDropshippingProductPage: React.FC<AddMultiSupplierDropshippingProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(multiSupplierDropshippingSchema),
    defaultValues: {
      dropshipCategory: '',
      supplierCoverageModel: '',
      supplierPriorityRule: '',
      autoFallbackEnabled: 'yes',
      inventoryMergeMode: '',
      syncFrequency: '',
      orderRoutingMode: '',
      splitShipmentAllowed: 'yes',
      processingTimeHours: 12,
      dispatchSlaDays: 2,
      returnFlowMode: '',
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
        sellerSubType: 'multi_supplier',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Multi-Supplier Dropshipping Payload:', payload);
      toast.success('Multi-supplier dropshipping product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add multi-supplier dropshipping product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Multi-Supplier Dropshipping Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Dropshipper • Subcategory: Multi-Supplier Dropshipping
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
        <h2 className="text-lg font-semibold text-gray-900">Product & Supplier Network Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Dropship Category *" options={dropshipCategoryOptions} {...register('dropshipCategory')} error={errors.dropshipCategory?.message} />
          <FormInput label="Product Category *" {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormInput label="Primary Supplier Name *" {...register('primarySupplierName')} error={errors.primarySupplierName?.message} />
          <FormInput label="Secondary Supplier Name *" {...register('secondarySupplierName')} error={errors.secondarySupplierName?.message} />
          <FormInput label="Tertiary Supplier Name" {...register('tertiarySupplierName')} error={errors.tertiarySupplierName?.message} />
          <FormSelect label="Supplier Coverage Model *" options={supplierCoverageOptions} {...register('supplierCoverageModel')} error={errors.supplierCoverageModel?.message} />
          <FormSelect label="Supplier Priority Rule *" options={supplierPriorityOptions} {...register('supplierPriorityRule')} error={errors.supplierPriorityRule?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Routing, Sync & Fulfillment Logic</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormSelect label="Auto Fallback Enabled *" options={yesNoOptions} {...register('autoFallbackEnabled')} error={errors.autoFallbackEnabled?.message} />
          <FormSelect label="Inventory Merge Mode *" options={inventoryMergeOptions} {...register('inventoryMergeMode')} error={errors.inventoryMergeMode?.message} />
          <FormSelect label="Sync Frequency *" options={syncFrequencyOptions} {...register('syncFrequency')} error={errors.syncFrequency?.message} />
          <FormSelect label="Order Routing Mode *" options={orderRoutingOptions} {...register('orderRoutingMode')} error={errors.orderRoutingMode?.message} />
          <FormSelect label="Split Shipment Allowed *" options={yesNoOptions} {...register('splitShipmentAllowed')} error={errors.splitShipmentAllowed?.message} />
          <FormInput type="number" label="Processing Time (Hours) *" {...register('processingTimeHours', { valueAsNumber: true })} error={errors.processingTimeHours?.message} />
          <FormInput type="number" label="Dispatch SLA (Days) *" {...register('dispatchSlaDays', { valueAsNumber: true })} error={errors.dispatchSlaDays?.message} />
          <FormSelect label="Return Flow Mode *" options={returnFlowOptions} {...register('returnFlowMode')} error={errors.returnFlowMode?.message} />
          <FormSelect label="Quality Check Mode *" options={qualityCheckOptions} {...register('qualityCheckMode')} error={errors.qualityCheckMode?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture full multi-supplier logic: supplier hierarchy, routing/fallback rules, sync failure handling, return ownership, and margin-risk controls..."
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

export default AddMultiSupplierDropshippingProductPage;
