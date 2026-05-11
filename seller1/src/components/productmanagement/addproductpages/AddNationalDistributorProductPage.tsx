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

const nationalDistributorProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  distributionCategory: z.string().min(1, 'Please select distribution category'),
  brand: z.string().min(2, 'Brand is required'),
  coverageModel: z.string().min(1, 'Please select coverage model'),
  coveredZones: z.string().min(2, 'Covered zones are required'),
  coveredStatesCount: z.number().int().min(1, 'Covered states must be at least 1'),
  keyMetroCities: z.string().min(2, 'Key metro cities are required'),
  nationalChannelMix: z.string().min(1, 'Please select national channel mix'),
  superStockistCount: z.number().int().min(0, 'Super stockist count cannot be negative'),
  distributorNodeCount: z.number().int().min(1, 'Distributor node count must be at least 1'),
  warehouseNetworkCount: z.number().int().min(1, 'Warehouse network count must be at least 1'),
  centralWarehouseLocation: z.string().min(2, 'Central warehouse location is required'),
  averageLeadTimeDays: z.number().int().min(1, 'Average lead time must be at least 1 day'),
  nationalReplenishmentCycleDays: z.number().int().min(1, 'Replenishment cycle must be at least 1 day'),
  dispatchModel: z.string().min(1, 'Please select dispatch model'),
  serviceLevelTarget: z.string().min(2, 'Service level target is required'),
  paymentTerms: z.string().min(1, 'Please select payment terms').optional(),
  creditDays: z.number().int().min(0, 'Credit days cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  hsCode: z.string().min(4, 'HS code is required').optional(),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  landedCostPerUnit: z.number().min(0, 'Landed cost cannot be negative').optional(),
  nationalDistributorPrice: z.number().min(0.01, 'National distributor price must be greater than 0').optional(),
  mrp: z.number().min(0.01, 'MRP must be greater than 0').optional(),
  nationalStockUnits: z.number().int().min(0, 'National stock cannot be negative').optional(),
  safetyStockUnits: z.number().int().min(0, 'Safety stock cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddNationalDistributorProductPageProps {
  editPayload?: any;
}

const distributionCategoryOptions = [
  { value: 'fmcg', label: 'FMCG' },
  { value: 'food_beverage', label: 'Food & Beverage' },
  { value: 'personal_care', label: 'Personal Care' },
  { value: 'pharma_otc', label: 'Pharma / OTC' },
  { value: 'consumer_durables', label: 'Consumer Durables' },
  { value: 'home_supplies', label: 'Home Supplies' }
];

const coverageModelOptions = [
  { value: 'pan_india_direct', label: 'Pan-India Direct Coverage' },
  { value: 'zonal_hub_spoke', label: 'Zonal Hub & Spoke' },
  { value: 'state_master_distributor', label: 'State Master Distributor Model' },
  { value: 'hybrid_national', label: 'Hybrid National Model' }
];

const nationalChannelMixOptions = [
  { value: 'general_trade_focus', label: 'General Trade Focus' },
  { value: 'modern_trade_focus', label: 'Modern Trade Focus' },
  { value: 'institutional_focus', label: 'Institutional Focus' },
  { value: 'balanced_mix', label: 'Balanced Mix' }
];

const dispatchModelOptions = [
  { value: 'centralized_dispatch', label: 'Centralized Dispatch' },
  { value: 'zonal_dispatch', label: 'Zonal Dispatch' },
  { value: '3pl_network', label: '3PL Network Dispatch' },
  { value: 'hybrid_dispatch', label: 'Hybrid Dispatch' }
];

const paymentTermsOptions = [
  { value: 'advance', label: 'Advance Payment' },
  { value: 'net_15', label: 'Net 15' },
  { value: 'net_30', label: 'Net 30' },
  { value: 'net_45', label: 'Net 45' },
  { value: 'rolling_credit', label: 'Rolling Credit' }
];

const taxClassOptions = [
  { value: 'gst_0', label: 'GST 0%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_28', label: 'GST 28%' }
];

const AddNationalDistributorProductPage: React.FC<AddNationalDistributorProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(nationalDistributorProductSchema),
    defaultValues: {
      distributionCategory: '',
      coverageModel: '',
      coveredStatesCount: 1,
      nationalChannelMix: '',
      superStockistCount: 0,
      distributorNodeCount: 1,
      warehouseNetworkCount: 1,
      averageLeadTimeDays: 4,
      nationalReplenishmentCycleDays: 7,
      dispatchModel: '',
      serviceLevelTarget: '95% OTIF',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'wholesaler',
        sellerSubType: 'national_distributor',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('National Distributor Product Payload:', payload);
      toast.success('National distributor product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add national distributor product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add National Distributor Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Wholesaler • Subcategory: National Distributor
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
        <h2 className="text-lg font-semibold text-gray-900">National Coverage & Product Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Distribution Category *" options={distributionCategoryOptions} {...register('distributionCategory')} error={errors.distributionCategory?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormSelect label="Coverage Model *" options={coverageModelOptions} {...register('coverageModel')} error={errors.coverageModel?.message} />
          <FormInput label="Covered Zones *" placeholder="e.g. North, West, South" {...register('coveredZones')} error={errors.coveredZones?.message} />
          <FormInput type="number" label="Covered States Count *" {...register('coveredStatesCount', { valueAsNumber: true })} error={errors.coveredStatesCount?.message} />
          <FormInput label="Key Metro Cities *" placeholder="e.g. Delhi, Mumbai, Bengaluru" {...register('keyMetroCities')} error={errors.keyMetroCities?.message} />
          <FormSelect label="National Channel Mix *" options={nationalChannelMixOptions} {...register('nationalChannelMix')} error={errors.nationalChannelMix?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Network & Operations</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <FormInput type="number" label="Super Stockist Count" {...register('superStockistCount', { valueAsNumber: true })} error={errors.superStockistCount?.message} />
          <FormInput type="number" label="Distributor Node Count *" {...register('distributorNodeCount', { valueAsNumber: true })} error={errors.distributorNodeCount?.message} />
          <FormInput type="number" label="Warehouse Network Count *" {...register('warehouseNetworkCount', { valueAsNumber: true })} error={errors.warehouseNetworkCount?.message} />
          <FormInput label="Central Warehouse Location *" {...register('centralWarehouseLocation')} error={errors.centralWarehouseLocation?.message} />
          <FormInput type="number" label="Average Lead Time (Days) *" {...register('averageLeadTimeDays', { valueAsNumber: true })} error={errors.averageLeadTimeDays?.message} />
          <FormInput type="number" label="Replenishment Cycle (Days) *" {...register('nationalReplenishmentCycleDays', { valueAsNumber: true })} error={errors.nationalReplenishmentCycleDays?.message} />
          <FormSelect label="Dispatch Model *" options={dispatchModelOptions} {...register('dispatchModel')} error={errors.dispatchModel?.message} />
          <FormInput label="Service Level Target *" placeholder="e.g. 95% OTIF" {...register('serviceLevelTarget')} error={errors.serviceLevelTarget?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture end-to-end national distribution details: territory design, node strategy, SLA, replenishment logic, escalation framework, and risk controls..."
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

export default AddNationalDistributorProductPage;
