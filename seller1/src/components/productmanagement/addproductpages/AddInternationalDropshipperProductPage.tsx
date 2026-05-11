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

const internationalDropshipperProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  dropshipCategory: z.string().min(1, 'Please select dropship category'),
  productCategory: z.string().min(2, 'Product category is required'),
  brand: z.string().min(2, 'Brand is required'),
  supplierName: z.string().min(2, 'Supplier name is required'),
  supplierCountry: z.string().min(2, 'Supplier country is required'),
  supplierType: z.string().min(1, 'Please select supplier type'),
  originPort: z.string().min(2, 'Origin port is required'),
  destinationMarkets: z.string().min(2, 'Destination markets are required'),
  shippingMode: z.string().min(1, 'Please select shipping mode'),
  incoterm: z.string().min(1, 'Please select incoterm'),
  customsResponsibility: z.string().min(1, 'Please select customs responsibility'),
  hsCode: z.string().min(4, 'HS code is required'),
  complianceRequirement: z.string().min(2, 'Compliance requirement is required'),
  inventorySyncMode: z.string().min(1, 'Please select inventory sync mode'),
  orderSyncFrequency: z.string().min(1, 'Please select order sync frequency'),
  processingTimeHours: z.number().int().min(1, 'Processing time must be at least 1 hour'),
  transitTimeDays: z.number().int().min(1, 'Transit time must be at least 1 day'),
  deliverySlaDays: z.number().int().min(1, 'Delivery SLA must be at least 1 day'),
  codAvailable: z.string().min(1, 'Please select COD availability'),
  returnPolicyDays: z.number().int().min(0, 'Return policy days cannot be negative'),
  returnFlow: z.string().min(1, 'Please select return flow'),
  sourceCostPerUnit: z.number().min(0, 'Source cost cannot be negative').optional(),
  crossBorderShippingCostPerUnit: z.number().min(0, 'Shipping cost cannot be negative').optional(),
  platformFeePerUnit: z.number().min(0, 'Platform fee cannot be negative').optional(),
  dutyTaxReservePerUnit: z.number().min(0, 'Duty/tax reserve cannot be negative').optional(),
  sellingPrice: z.number().min(0.01, 'Selling price must be greater than 0').optional(),
  mrp: z.number().min(0.01, 'MRP must be greater than 0').optional(),
  fxSettlementCurrency: z.string().min(1, 'Please select settlement currency').optional(),
  supplierSku: z.string().min(3, 'Supplier SKU is required'),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  virtualStockUnits: z.number().int().min(0, 'Virtual stock cannot be negative').optional(),
  reorderBufferUnits: z.number().int().min(0, 'Reorder buffer cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddInternationalDropshipperProductPageProps {
  editPayload?: any;
}

const dropshipCategoryOptions = [
  { value: 'fashion_accessories', label: 'Fashion Accessories' },
  { value: 'electronics_gadgets', label: 'Electronics & Gadgets' },
  { value: 'home_living', label: 'Home & Living' },
  { value: 'beauty_personal_care', label: 'Beauty & Personal Care' },
  { value: 'lifestyle_products', label: 'Lifestyle Products' },
  { value: 'general_merchandise', label: 'General Merchandise' }
];

const supplierTypeOptions = [
  { value: 'manufacturer_direct', label: 'Manufacturer Direct' },
  { value: 'cross_border_aggregator', label: 'Cross-border Aggregator' },
  { value: 'wholesale_hub', label: 'Wholesale Hub Supplier' },
  { value: 'trading_company', label: 'Trading Company' }
];

const shippingModeOptions = [
  { value: 'air_packet', label: 'Air Packet' },
  { value: 'air_express', label: 'Air Express' },
  { value: 'sea_consolidated', label: 'Sea Consolidated' },
  { value: 'hybrid_linehaul', label: 'Hybrid Linehaul' }
];

const incotermOptions = [
  { value: 'exw', label: 'EXW' },
  { value: 'fob', label: 'FOB' },
  { value: 'cif', label: 'CIF' },
  { value: 'ddp', label: 'DDP' }
];

const customsResponsibilityOptions = [
  { value: 'seller_handled', label: 'Seller Handled' },
  { value: 'supplier_handled', label: 'Supplier Handled' },
  { value: 'shared', label: 'Shared Responsibility' }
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

const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const returnFlowOptions = [
  { value: 'local_return_hub', label: 'Local Return Hub' },
  { value: 'return_to_origin', label: 'Return to Origin Country' },
  { value: 'refund_without_return', label: 'Refund Without Return (Policy-based)' }
];

const fxCurrencyOptions = [
  { value: 'usd', label: 'USD' },
  { value: 'eur', label: 'EUR' },
  { value: 'gbp', label: 'GBP' },
  { value: 'aed', label: 'AED' },
  { value: 'inr', label: 'INR' }
];

const AddInternationalDropshipperProductPage: React.FC<AddInternationalDropshipperProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(internationalDropshipperProductSchema),
    defaultValues: {
      dropshipCategory: '',
      supplierType: '',
      shippingMode: '',
      incoterm: '',
      customsResponsibility: '',
      inventorySyncMode: '',
      orderSyncFrequency: '',
      processingTimeHours: 24,
      transitTimeDays: 10,
      deliverySlaDays: 14,
      codAvailable: 'no',
      returnPolicyDays: 7,
      returnFlow: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'dropshipper',
        sellerSubType: 'international_dropshipper',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('International Dropshipper Product Payload:', payload);
      toast.success('International dropshipper product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add international dropshipper product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add International Dropshipper Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Dropshipper • Subcategory: International Dropshipper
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
        <h2 className="text-lg font-semibold text-gray-900">Product & Cross-border Supplier Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Dropship Category *" options={dropshipCategoryOptions} {...register('dropshipCategory')} error={errors.dropshipCategory?.message} />
          <FormInput label="Product Category *" {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormInput label="Supplier Name *" {...register('supplierName')} error={errors.supplierName?.message} />
          <FormInput label="Supplier Country *" {...register('supplierCountry')} error={errors.supplierCountry?.message} />
          <FormSelect label="Supplier Type *" options={supplierTypeOptions} {...register('supplierType')} error={errors.supplierType?.message} />
          <FormInput label="Origin Port *" {...register('originPort')} error={errors.originPort?.message} />
          <FormInput label="Destination Markets *" placeholder="e.g. India, UAE" {...register('destinationMarkets')} error={errors.destinationMarkets?.message} />
          <FormInput label="Supplier SKU *" {...register('supplierSku')} error={errors.supplierSku?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Logistics, Customs & Sync Workflow</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormSelect label="Shipping Mode *" options={shippingModeOptions} {...register('shippingMode')} error={errors.shippingMode?.message} />
          <FormSelect label="Incoterm *" options={incotermOptions} {...register('incoterm')} error={errors.incoterm?.message} />
          <FormSelect label="Customs Responsibility *" options={customsResponsibilityOptions} {...register('customsResponsibility')} error={errors.customsResponsibility?.message} />
          <FormInput label="HS Code *" {...register('hsCode')} error={errors.hsCode?.message} />
          <FormInput label="Compliance Requirement *" placeholder="e.g. CE + RoHS + local import rules" {...register('complianceRequirement')} error={errors.complianceRequirement?.message} />
          <FormSelect label="Inventory Sync Mode *" options={inventorySyncOptions} {...register('inventorySyncMode')} error={errors.inventorySyncMode?.message} />
          <FormSelect label="Order Sync Frequency *" options={orderSyncFrequencyOptions} {...register('orderSyncFrequency')} error={errors.orderSyncFrequency?.message} />
          <FormInput type="number" label="Processing Time (Hours) *" {...register('processingTimeHours', { valueAsNumber: true })} error={errors.processingTimeHours?.message} />
          <FormInput type="number" label="Transit Time (Days) *" {...register('transitTimeDays', { valueAsNumber: true })} error={errors.transitTimeDays?.message} />
          <FormInput type="number" label="Delivery SLA (Days) *" {...register('deliverySlaDays', { valueAsNumber: true })} error={errors.deliverySlaDays?.message} />
          <FormSelect label="COD Available *" options={yesNoOptions} {...register('codAvailable')} error={errors.codAvailable?.message} />
          <FormInput type="number" label="Return Policy (Days)" {...register('returnPolicyDays', { valueAsNumber: true })} error={errors.returnPolicyDays?.message} />
          <FormSelect label="Return Flow *" options={returnFlowOptions} {...register('returnFlow')} error={errors.returnFlow?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture full international dropshipping details: supplier-country risks, customs and compliance assumptions, delivery commitments, return strategy, and margin controls..."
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

export default AddInternationalDropshipperProductPage;
