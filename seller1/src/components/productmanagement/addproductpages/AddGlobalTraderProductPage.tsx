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

const globalTraderProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  tradeCategory: z.string().min(1, 'Please select trade category'),
  productCategory: z.string().min(2, 'Product category is required'),
  brand: z.string().min(2, 'Brand is required'),
  originCountries: z.string().min(2, 'Origin countries are required'),
  destinationMarkets: z.string().min(2, 'Destination markets are required'),
  keyTradeRoute: z.string().min(2, 'Key trade route is required'),
  sourcingModel: z.string().min(1, 'Please select sourcing model').optional(),
  fulfillmentModel: z.string().min(1, 'Please select fulfillment model').optional(),
  incoterm: z.string().min(1, 'Please select incoterm').optional(),
  shippingMode: z.string().min(1, 'Please select shipping mode').optional(),
  averageTransitDays: z.number().int().min(1, 'Average transit days must be at least 1').optional(),
  hsCode: z.string().min(4, 'HS code is required').optional(),
  regulatoryCoverage: z.string().min(2, 'Regulatory coverage is required').optional(),
  certificateMatrix: z.string().min(2, 'Certificate matrix is required').optional(),
  fxSettlementCurrency: z.string().min(1, 'Please select settlement currency').optional(),
  paymentTerms: z.string().min(1, 'Please select payment terms').optional(),
  creditDays: z.number().int().min(0, 'Credit days cannot be negative').optional(),
  moqUnits: z.number().int().min(1, 'MOQ units must be at least 1').optional(),
  leadTimeDays: z.number().int().min(1, 'Lead time days must be at least 1').optional(),
  landedCostPerUnit: z.number().min(0, 'Landed cost cannot be negative').optional(),
  tradePricePerUnit: z.number().min(0.01, 'Trade price must be greater than 0').optional(),
  benchmarkMarketPrice: z.number().min(0.01, 'Benchmark market price must be greater than 0').optional(),
  barcodeGtin: z.string().min(4, 'Barcode/GTIN is required').optional(),
  stockUnits: z.number().int().min(0, 'Stock units cannot be negative').optional(),
  safetyStockUnits: z.number().int().min(0, 'Safety stock cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddGlobalTraderProductPageProps {
  editPayload?: any;
}

const tradeCategoryOptions = [
  { value: 'multi_country_fmcg', label: 'Multi-country FMCG' },
  { value: 'industrial_cross_border', label: 'Industrial Cross-border' },
  { value: 'agri_commodity', label: 'Agri Commodity Trade' },
  { value: 'consumer_electronics', label: 'Consumer Electronics Trade' },
  { value: 'specialty_products', label: 'Specialty Products' },
  { value: 'mixed_global_portfolio', label: 'Mixed Global Portfolio' }
];

const sourcingModelOptions = [
  { value: 'direct_factory', label: 'Direct Factory Sourcing' },
  { value: 'aggregated_suppliers', label: 'Aggregated Supplier Sourcing' },
  { value: 'trading_hub', label: 'Trading Hub Sourcing' },
  { value: 'hybrid', label: 'Hybrid Sourcing' }
];

const fulfillmentModelOptions = [
  { value: 'origin_country_fulfillment', label: 'Origin Country Fulfillment' },
  { value: 'destination_warehouse', label: 'Destination Warehouse Fulfillment' },
  { value: 'bonded_warehouse', label: 'Bonded Warehouse Fulfillment' },
  { value: 'hybrid_global_fulfillment', label: 'Hybrid Global Fulfillment' }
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
  { value: 'rail_freight', label: 'Rail Freight' },
  { value: 'multimodal', label: 'Multimodal' }
];

const fxCurrencyOptions = [
  { value: 'usd', label: 'USD' },
  { value: 'eur', label: 'EUR' },
  { value: 'gbp', label: 'GBP' },
  { value: 'aed', label: 'AED' },
  { value: 'inr', label: 'INR' }
];

const paymentTermsOptions = [
  { value: 'advance', label: 'Advance Payment' },
  { value: 'lc_at_sight', label: 'LC at Sight' },
  { value: 'usance_lc', label: 'Usance LC' },
  { value: 'net_30', label: 'Net 30' },
  { value: 'net_60', label: 'Net 60' }
];

const AddGlobalTraderProductPage: React.FC<AddGlobalTraderProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(globalTraderProductSchema),
    defaultValues: {
      tradeCategory: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'import_export',
        sellerSubType: 'global_trader',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Global Trader Product Payload:', payload);
      toast.success('Global trader product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add global trader product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Global Trader Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Importer / Exporter • Subcategory: Global Trader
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
        <h2 className="text-lg font-semibold text-gray-900">Global Trade Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Trade Category *" options={tradeCategoryOptions} {...register('tradeCategory')} error={errors.tradeCategory?.message} />
          <FormInput label="Product Category *" {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormInput label="Origin Countries *" placeholder="e.g. China, Vietnam" {...register('originCountries')} error={errors.originCountries?.message} />
          <FormInput label="Destination Markets *" placeholder="e.g. UAE, India, Kenya" {...register('destinationMarkets')} error={errors.destinationMarkets?.message} />
          <FormInput label="Key Trade Route *" placeholder="e.g. Shanghai -> Jebel Ali" {...register('keyTradeRoute')} error={errors.keyTradeRoute?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture full global-trading details: multi-country sourcing assumptions, regulatory checkpoints, FX and payment risk controls, and execution model..."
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

export default AddGlobalTraderProductPage;
