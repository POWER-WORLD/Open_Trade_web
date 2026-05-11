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

const digitalContentProductSchema = z.object({
  contentTitle: z.string().min(3, 'Content title must be at least 3 characters'),
  contentCategory: z.string().min(1, 'Please select content category'),
  contentType: z.string().min(1, 'Please select content type'),
  creatorName: z.string().min(2, 'Creator name is required'),
  language: z.string().min(2, 'Language is required'),
  contentFormat: z.string().min(1, 'Please select content format'),
  fileSizeMb: z.number().min(0.1, 'File size should be greater than 0'),
  durationMinutes: z.number().int().min(0, 'Duration cannot be negative'),
  accessModel: z.string().min(1, 'Please select access model'),
  licenseType: z.string().min(1, 'Please select license type'),
  drmProtection: z.string().min(1, 'Please select DRM protection setting'),
  downloadLimit: z.number().int().min(0, 'Download limit cannot be negative'),
  validityDays: z.number().int().min(0, 'Validity days cannot be negative'),
  updateFrequency: z.string().min(1, 'Please select update frequency'),
  supportLevel: z.string().min(1, 'Please select support level'),
  refundPolicyDays: z.number().int().min(0, 'Refund policy days cannot be negative'),
  complianceRequirement: z.string().min(2, 'Compliance requirement is required'),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  productionCost: z.number().min(0, 'Production cost cannot be negative').optional(),
  sellingPrice: z.number().min(0.01, 'Selling price must be greater than 0').optional(),
  bundlePrice: z.number().min(0.01, 'Bundle price must be greater than 0').optional(),
  contentSkuPrefix: z.string().min(2, 'Content SKU prefix is required').optional(),
  availableLicenses: z.number().int().min(0, 'Available licenses cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddDigitalContentProductPageProps {
  editPayload?: any;
}

const contentCategoryOptions = [
  { value: 'video_content', label: 'Video Content' },
  { value: 'audio_content', label: 'Audio Content' },
  { value: 'documents_guides', label: 'Documents & Guides' },
  { value: 'graphics_assets', label: 'Graphics Assets' },
  { value: 'membership_content', label: 'Membership Content' },
  { value: 'mixed_content', label: 'Mixed Content Bundle' }
];

const contentTypeOptions = [
  { value: 'single_item', label: 'Single Item' },
  { value: 'series', label: 'Series' },
  { value: 'bundle_pack', label: 'Bundle Pack' },
  { value: 'subscription_library', label: 'Subscription Library' }
];

const contentFormatOptions = [
  { value: 'mp4', label: 'MP4' },
  { value: 'mp3', label: 'MP3' },
  { value: 'pdf', label: 'PDF' },
  { value: 'zip', label: 'ZIP Bundle' },
  { value: 'web_access', label: 'Web Access Only' }
];

const accessModelOptions = [
  { value: 'one_time_purchase', label: 'One-time Purchase' },
  { value: 'subscription', label: 'Subscription' },
  { value: 'limited_time_access', label: 'Limited-time Access' },
  { value: 'lifetime_access', label: 'Lifetime Access' }
];

const licenseTypeOptions = [
  { value: 'personal_use', label: 'Personal Use' },
  { value: 'commercial_use', label: 'Commercial Use' },
  { value: 'extended_commercial', label: 'Extended Commercial' },
  { value: 'enterprise_license', label: 'Enterprise License' }
];

const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const updateFrequencyOptions = [
  { value: 'no_updates', label: 'No Updates' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'on_demand', label: 'On Demand' }
];

const supportLevelOptions = [
  { value: 'email_support', label: 'Email Support' },
  { value: 'priority_support', label: 'Priority Support' },
  { value: 'community_only', label: 'Community Only' },
  { value: 'no_support', label: 'No Support' }
];

const taxClassOptions = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'zero_rated_export', label: 'Zero Rated Export' }
];

const AddDigitalContentProductPage: React.FC<AddDigitalContentProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(digitalContentProductSchema),
    defaultValues: {
      contentCategory: '',
      contentType: '',
      contentFormat: '',
      fileSizeMb: 1,
      durationMinutes: 0,
      accessModel: '',
      licenseType: '',
      drmProtection: 'yes',
      downloadLimit: 3,
      validityDays: 365,
      updateFrequency: '',
      supportLevel: '',
      refundPolicyDays: 7,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'digital_product',
        sellerSubType: 'digital_content',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Digital Content Payload:', payload);
      toast.success('Digital content product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add digital content product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Digital Content Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Digital Product • Subcategory: Digital Content
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Digital Content'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Content Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Content Title *" {...register('contentTitle')} error={errors.contentTitle?.message} />
          <FormSelect label="Content Category *" options={contentCategoryOptions} {...register('contentCategory')} error={errors.contentCategory?.message} />
          <FormSelect label="Content Type *" options={contentTypeOptions} {...register('contentType')} error={errors.contentType?.message} />
          <FormInput label="Creator Name *" {...register('creatorName')} error={errors.creatorName?.message} />
          <FormInput label="Language *" {...register('language')} error={errors.language?.message} />
          <FormSelect label="Content Format *" options={contentFormatOptions} {...register('contentFormat')} error={errors.contentFormat?.message} />
          <FormInput type="number" step="0.1" label="File Size (MB)" {...register('fileSizeMb', { valueAsNumber: true })} error={errors.fileSizeMb?.message} />
          <FormInput type="number" label="Duration (Minutes)" {...register('durationMinutes', { valueAsNumber: true })} error={errors.durationMinutes?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Access, License & Delivery Rules</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormSelect label="Access Model *" options={accessModelOptions} {...register('accessModel')} error={errors.accessModel?.message} />
          <FormSelect label="License Type *" options={licenseTypeOptions} {...register('licenseType')} error={errors.licenseType?.message} />
          <FormSelect label="DRM Protection *" options={yesNoOptions} {...register('drmProtection')} error={errors.drmProtection?.message} />
          <FormInput type="number" label="Download Limit" {...register('downloadLimit', { valueAsNumber: true })} error={errors.downloadLimit?.message} />
          <FormInput type="number" label="Validity (Days)" {...register('validityDays', { valueAsNumber: true })} error={errors.validityDays?.message} />
          <FormSelect label="Update Frequency *" options={updateFrequencyOptions} {...register('updateFrequency')} error={errors.updateFrequency?.message} />
          <FormSelect label="Support Level *" options={supportLevelOptions} {...register('supportLevel')} error={errors.supportLevel?.message} />
          <FormInput type="number" label="Refund Policy (Days)" {...register('refundPolicyDays', { valueAsNumber: true })} error={errors.refundPolicyDays?.message} />
          <FormInput label="Compliance Requirement *" placeholder="e.g. Copyright + licensing disclosures" {...register('complianceRequirement')} error={errors.complianceRequirement?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture complete digital-content details: audience value, content coverage, usage rights, update and support policy, and monetization logic..."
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

export default AddDigitalContentProductPage;
