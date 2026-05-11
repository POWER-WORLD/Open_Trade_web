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

const specialtyStoreProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  specialtyDomain: z.string().min(1, 'Please select specialty domain'),
  nicheCategory: z.string().min(2, 'Niche category is required'),
  brand: z.string().min(2, 'Brand is required'),
  curationTag: z.string().min(2, 'Curation tag is required'),
  authenticityLevel: z.string().min(1, 'Please select authenticity level'),
  qualityGrade: z.string().min(1, 'Please select quality grade'),
  sourcingRegion: z.string().min(2, 'Sourcing region is required'),
  certification: z.string().optional(),
  shelfLifeMonths: z.number().int().min(0, 'Shelf life cannot be negative'),
  storageCondition: z.string().min(3, 'Storage condition is required'),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  minOrderQty: z.number().int().min(1, 'Minimum order quantity must be at least 1'),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

interface AddSpecialtyStoreProductPageProps {
  editPayload?: any;
}

const specialtyDomainOptions = [
  { value: 'organic_natural', label: 'Organic & Natural' },
  { value: 'gourmet_food', label: 'Gourmet Food' },
  { value: 'premium_fashion', label: 'Premium Fashion' },
  { value: 'collectibles', label: 'Collectibles' },
  { value: 'wellness', label: 'Wellness Products' },
  { value: 'artisanal_goods', label: 'Artisanal Goods' }
];

const authenticityLevelOptions = [
  { value: 'standard', label: 'Standard' },
  { value: 'verified_source', label: 'Verified Source' },
  { value: 'certified_authentic', label: 'Certified Authentic' },
  { value: 'limited_edition', label: 'Limited Edition' }
];

const qualityGradeOptions = [
  { value: 'premium', label: 'Premium' },
  { value: 'export_quality', label: 'Export Quality' },
  { value: 'luxury', label: 'Luxury' },
  { value: 'artisan_grade', label: 'Artisan Grade' }
];

const AddSpecialtyStoreProductPage: React.FC<AddSpecialtyStoreProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(specialtyStoreProductSchema),
    defaultValues: {
      specialtyDomain: '',
      authenticityLevel: '',
      qualityGrade: '',
      shelfLifeMonths: 0,
      minOrderQty: 1,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'business_seller',
        sellerSubType: 'specialty_store',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Specialty Store Product Payload:', payload);
      toast.success('Specialty store product added successfully');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Specialty Store Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Business Seller • Subcategory: Specialty Store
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
        <h2 className="text-lg font-semibold text-gray-900">Specialty Product Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormSelect label="Specialty Domain *" options={specialtyDomainOptions} {...register('specialtyDomain')} error={errors.specialtyDomain?.message} />
          <FormInput label="Niche Category *" placeholder="e.g. Single-origin coffee" {...register('nicheCategory')} error={errors.nicheCategory?.message} />
          <FormInput label="Curation Tag *" placeholder="e.g. Handpicked, Signature" {...register('curationTag')} error={errors.curationTag?.message} />
          <FormInput label="Sourcing Region *" placeholder="e.g. Darjeeling, Tuscany" {...register('sourcingRegion')} error={errors.sourcingRegion?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Quality & Authenticity</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormSelect label="Authenticity Level *" options={authenticityLevelOptions} {...register('authenticityLevel')} error={errors.authenticityLevel?.message} />
          <FormSelect label="Quality Grade *" options={qualityGradeOptions} {...register('qualityGrade')} error={errors.qualityGrade?.message} />
          <FormInput label="Certification" placeholder="e.g. Organic, Fair Trade" {...register('certification')} error={errors.certification?.message} />
          <FormInput type="number" label="Shelf Life (Months)" {...register('shelfLifeMonths', { valueAsNumber: true })} error={errors.shelfLifeMonths?.message} />
          <FormInput label="Storage Condition *" placeholder="e.g. Cool & dry place" {...register('storageCondition')} error={errors.storageCondition?.message} />
          <FormInput type="number" label="Minimum Order Qty *" {...register('minOrderQty', { valueAsNumber: true })} error={errors.minOrderQty?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe unique value, sourcing story, quality promise, and product highlights..."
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

export default AddSpecialtyStoreProductPage;
