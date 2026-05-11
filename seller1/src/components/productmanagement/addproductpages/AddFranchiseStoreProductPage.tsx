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

const franchiseStoreProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  franchiseBrand: z.string().min(2, 'Franchise brand is required'),
  outletCode: z.string().min(3, 'Outlet code is required'),
  outletRegion: z.string().min(2, 'Outlet region is required'),
  productCategory: z.string().min(1, 'Please select product category'),
  menuOrCatalogGroup: z.string().min(2, 'Menu/catalog group is required'),
  franchiseApprovalId: z.string().min(3, 'Franchise approval id is required'),
  priceBand: z.string().min(1, 'Please select price band'),
  standardizationLevel: z.string().min(1, 'Please select standardization level'),
  packagingProtocol: z.string().min(1, 'Please select packaging protocol'),
  dispatchMode: z.string().min(1, 'Please select dispatch mode'),
  barcodeOrInternalCode: z.string().min(3, 'Barcode/internal code is required'),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  returnPolicyDays: z.number().int().min(0, 'Return policy days cannot be negative'),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

interface AddFranchiseStoreProductPageProps {
  editPayload?: any;
}

const productCategoryOptions = [
  { value: 'food_beverage', label: 'Food & Beverage' },
  { value: 'fashion', label: 'Fashion' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'beauty', label: 'Beauty' },
  { value: 'home', label: 'Home' },
  { value: 'lifestyle', label: 'Lifestyle' }
];

const priceBandOptions = [
  { value: 'budget', label: 'Budget' },
  { value: 'mid_range', label: 'Mid-range' },
  { value: 'premium', label: 'Premium' },
  { value: 'luxury', label: 'Luxury' }
];

const standardizationLevelOptions = [
  { value: 'strict_global', label: 'Strict Global Standard' },
  { value: 'regional_adaptation', label: 'Regional Adaptation' },
  { value: 'outlet_level_controlled', label: 'Outlet-level Controlled' }
];

const packagingProtocolOptions = [
  { value: 'brand_standard', label: 'Brand Standard' },
  { value: 'tamper_proof', label: 'Tamper-proof' },
  { value: 'cold_chain', label: 'Cold-chain Packaging' },
  { value: 'eco_pack', label: 'Eco Packaging' }
];

const dispatchModeOptions = [
  { value: 'pickup', label: 'Store Pickup' },
  { value: 'local_delivery', label: 'Local Delivery' },
  { value: 'courier', label: 'Courier Dispatch' },
  { value: 'hybrid', label: 'Hybrid Dispatch' }
];

const AddFranchiseStoreProductPage: React.FC<AddFranchiseStoreProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(franchiseStoreProductSchema),
    defaultValues: {
      productCategory: '',
      priceBand: '',
      standardizationLevel: '',
      packagingProtocol: '',
      dispatchMode: '',
      returnPolicyDays: 7,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'business_seller',
        sellerSubType: 'franchise_store',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Franchise Store Product Payload:', payload);
      toast.success('Franchise store product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Franchise Store Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Business Seller • Subcategory: Franchise Store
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
        <h2 className="text-lg font-semibold text-gray-900">Franchise Product Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormInput label="Franchise Brand *" {...register('franchiseBrand')} error={errors.franchiseBrand?.message} />
          <FormInput label="Outlet Code *" {...register('outletCode')} error={errors.outletCode?.message} />
          <FormInput label="Outlet Region *" {...register('outletRegion')} error={errors.outletRegion?.message} />
          <FormSelect label="Product Category *" options={productCategoryOptions} {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Menu/Catalog Group *" {...register('menuOrCatalogGroup')} error={errors.menuOrCatalogGroup?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Franchise Control & Operations</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput label="Franchise Approval ID *" {...register('franchiseApprovalId')} error={errors.franchiseApprovalId?.message} />
          <FormSelect label="Price Band *" options={priceBandOptions} {...register('priceBand')} error={errors.priceBand?.message} />
          <FormSelect label="Standardization Level *" options={standardizationLevelOptions} {...register('standardizationLevel')} error={errors.standardizationLevel?.message} />
          <FormSelect label="Packaging Protocol *" options={packagingProtocolOptions} {...register('packagingProtocol')} error={errors.packagingProtocol?.message} />
          <FormSelect label="Dispatch Mode *" options={dispatchModeOptions} {...register('dispatchMode')} error={errors.dispatchMode?.message} />
          <FormInput label="Barcode / Internal Code *" {...register('barcodeOrInternalCode')} error={errors.barcodeOrInternalCode?.message} />
          <FormInput type="number" label="Return Policy (Days) *" {...register('returnPolicyDays', { valueAsNumber: true })} error={errors.returnPolicyDays?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe franchise standards, product positioning, operations notes, and customer value..."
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

export default AddFranchiseStoreProductPage;
