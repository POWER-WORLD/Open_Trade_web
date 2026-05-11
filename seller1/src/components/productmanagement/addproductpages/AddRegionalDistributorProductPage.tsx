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

const regionalDistributorProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  distributionCategory: z.string().min(1, 'Please select distribution category'),
  brand: z.string().min(2, 'Brand is required'),
  territoryZone: z.string().min(1, 'Please select territory zone'),
  territoryState: z.string().min(2, 'Territory state is required'),
  serviceCities: z.string().min(2, 'Service cities are required'),
  channelType: z.string().min(1, 'Please select channel type'),
  dealerNetworkSize: z.number().int().min(1, 'Dealer network size must be at least 1'),
  warehouseLocation: z.string().min(2, 'Warehouse location is required'),
  warehouseCapacityUnits: z.number().int().min(1, 'Warehouse capacity must be at least 1'),
  replenishmentCycleDays: z.number().int().min(1, 'Replenishment cycle must be at least 1 day'),
  leadTimeDays: z.number().int().min(1, 'Lead time must be at least 1 day'),
  dispatchMode: z.string().min(1, 'Please select dispatch mode'),
  paymentTerms: z.string().min(1, 'Please select payment terms'),
  creditDays: z.number().int().min(0, 'Credit days cannot be negative'),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  hsCode: z.string().min(4, 'HS code is required').optional(),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  unitCost: z.number().min(0, 'Unit cost cannot be negative').optional(),
  distributorPrice: z.number().min(0.01, 'Distributor price must be greater than 0').optional(),
  mrp: z.number().min(0.01, 'MRP must be greater than 0').optional(),
  stockUnits: z.number().int().min(0, 'Stock units cannot be negative').optional(),
  safetyStockUnits: z.number().int().min(0, 'Safety stock cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddRegionalDistributorProductPageProps {
  editPayload?: any;
}

const distributionCategoryOptions = [
  { value: 'fmcg', label: 'FMCG' },
  { value: 'food_beverage', label: 'Food & Beverage' },
  { value: 'pharma_otc', label: 'Pharma / OTC' },
  { value: 'personal_care', label: 'Personal Care' },
  { value: 'home_supplies', label: 'Home Supplies' },
  { value: 'consumer_durables', label: 'Consumer Durables' }
];

const territoryZoneOptions = [
  { value: 'north', label: 'North Zone' },
  { value: 'south', label: 'South Zone' },
  { value: 'east', label: 'East Zone' },
  { value: 'west', label: 'West Zone' },
  { value: 'central', label: 'Central Zone' },
  { value: 'north_east', label: 'North-East Zone' }
];

const channelTypeOptions = [
  { value: 'retail_trade', label: 'Retail Trade' },
  { value: 'modern_trade', label: 'Modern Trade' },
  { value: 'wholesale_market', label: 'Wholesale Market' },
  { value: 'institutional', label: 'Institutional Channel' },
  { value: 'mixed_channel', label: 'Mixed Channel' }
];

const dispatchModeOptions = [
  { value: 'self_logistics', label: 'Self Logistics' },
  { value: '3pl', label: '3PL Logistics' },
  { value: 'hybrid', label: 'Hybrid Dispatch' }
];

const paymentTermsOptions = [
  { value: 'advance', label: 'Advance Payment' },
  { value: 'net_7', label: 'Net 7' },
  { value: 'net_15', label: 'Net 15' },
  { value: 'net_30', label: 'Net 30' },
  { value: 'rolling_credit', label: 'Rolling Credit' }
];

const taxClassOptions = [
  { value: 'gst_0', label: 'GST 0%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_28', label: 'GST 28%' }
];

const AddRegionalDistributorProductPage: React.FC<AddRegionalDistributorProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(regionalDistributorProductSchema),
    defaultValues: {
      distributionCategory: '',
      territoryZone: '',
      channelType: '',
      dealerNetworkSize: 10,
      warehouseCapacityUnits: 1000,
      replenishmentCycleDays: 7,
      leadTimeDays: 3,
      dispatchMode: '',
      paymentTerms: '',
      creditDays: 0,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'wholesaler',
        sellerSubType: 'regional_distributor',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Regional Distributor Product Payload:', payload);
      toast.success('Regional distributor product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add regional distributor product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Regional Distributor Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Wholesaler • Subcategory: Regional Distributor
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
        <h2 className="text-lg font-semibold text-gray-900">Territory & Product Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Distribution Category *" options={distributionCategoryOptions} {...register('distributionCategory')} error={errors.distributionCategory?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormSelect label="Territory Zone *" options={territoryZoneOptions} {...register('territoryZone')} error={errors.territoryZone?.message} />
          <FormInput label="Territory State *" {...register('territoryState')} error={errors.territoryState?.message} />
          <FormInput label="Service Cities *" placeholder="e.g. Jaipur, Kota, Udaipur" {...register('serviceCities')} error={errors.serviceCities?.message} />
          <FormSelect label="Channel Type *" options={channelTypeOptions} {...register('channelType')} error={errors.channelType?.message} />
          <FormInput type="number" label="Dealer Network Size *" {...register('dealerNetworkSize', { valueAsNumber: true })} error={errors.dealerNetworkSize?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Warehouse & Operations</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Warehouse Location *" {...register('warehouseLocation')} error={errors.warehouseLocation?.message} />
          <FormInput type="number" label="Warehouse Capacity (Units) *" {...register('warehouseCapacityUnits', { valueAsNumber: true })} error={errors.warehouseCapacityUnits?.message} />
          <FormInput type="number" label="Replenishment Cycle (Days) *" {...register('replenishmentCycleDays', { valueAsNumber: true })} error={errors.replenishmentCycleDays?.message} />
          <FormInput type="number" label="Lead Time (Days) *" {...register('leadTimeDays', { valueAsNumber: true })} error={errors.leadTimeDays?.message} />
          <FormSelect label="Dispatch Mode *" options={dispatchModeOptions} {...register('dispatchMode')} error={errors.dispatchMode?.message} />
          <FormSelect label="Payment Terms *" options={paymentTermsOptions} {...register('paymentTerms')} error={errors.paymentTerms?.message} />
          <FormInput type="number" label="Credit Days" {...register('creditDays', { valueAsNumber: true })} error={errors.creditDays?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture regional-distribution details: market coverage, dealer servicing model, replenishment process, logistics constraints, and service commitments..."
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

export default AddRegionalDistributorProductPage;
