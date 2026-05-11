import React, { FC, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { ProductImagesField } from '@/components/ui/product-images-field';
import { useProductImages } from '@/hooks/useProductImages';

interface EditPayload {
  images?: string[];
  [key: string]: any;
}

interface SelectOption {
  value: string;
  label: string;
}

interface AddDigitalMarketingServicesPageProps {
  editPayload?: EditPayload;
}

const digitalMarketingServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  marketingServiceType: z.string().min(1, 'Please select marketing service type'),
  campaignObjective: z.string().min(1, 'Please select campaign objective'),
  targetPlatform: z.string().min(1, 'Please select target platform'),
  targetAudienceType: z.string().min(1, 'Please select target audience type'),
  engagementModel: z.string().min(1, 'Please select engagement model'),
  deliverablesModel: z.string().min(1, 'Please select deliverables model'),
  adManagementIncluded: z.string().min(1, 'Please select ad management option'),
  contentCreationIncluded: z.string().min(1, 'Please select content creation option'),
  seoIncluded: z.string().min(1, 'Please select SEO option'),
  reportingFrequency: z.string().min(1, 'Please select reporting frequency'),
  expectedKickoffDays: z.number().int().min(1, 'Kickoff time must be at least 1 day'),
  minimumContractMonths: z.number().int().min(1, 'Minimum contract must be at least 1 month'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  accountManagerProvided: z.string().min(1, 'Please select account manager option'),
  setupFee: z.number().min(0, 'Setup fee cannot be negative').optional(),
  monthlyRetainer: z.number().min(0, 'Monthly retainer cannot be negative').optional(),
  adBudgetMin: z.number().min(0, 'Minimum ad budget cannot be negative').optional(),
  adBudgetMax: z.number().min(0, 'Maximum ad budget cannot be negative').optional(),
  performanceBonusPercent: z.number().min(0).max(100, 'Performance bonus should be between 0 and 100').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type DigitalMarketingFormData = z.infer<typeof digitalMarketingServiceSchema>;

const marketingServiceTypeOptions: SelectOption[] = [
  { value: 'social_media_marketing', label: 'Social Media Marketing' },
  { value: 'search_engine_marketing', label: 'Search Engine Marketing' },
  { value: 'seo_optimization', label: 'SEO Optimization' },
  { value: 'performance_marketing', label: 'Performance Marketing' },
  { value: 'content_marketing', label: 'Content Marketing' },
  { value: 'email_marketing', label: 'Email Marketing' }
];

const campaignObjectiveOptions: SelectOption[] = [
  { value: 'brand_awareness', label: 'Brand Awareness' },
  { value: 'lead_generation', label: 'Lead Generation' },
  { value: 'sales_conversion', label: 'Sales Conversion' },
  { value: 'website_traffic', label: 'Website Traffic' },
  { value: 'app_installs', label: 'App Installs' }
];

const targetPlatformOptions: SelectOption[] = [
  { value: 'google_ads', label: 'Google Ads' },
  { value: 'meta_ads', label: 'Meta Ads' },
  { value: 'linkedin_ads', label: 'LinkedIn Ads' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'multi_platform', label: 'Multi-platform' }
];

const targetAudienceTypeOptions: SelectOption[] = [
  { value: 'b2c', label: 'B2C' },
  { value: 'b2b', label: 'B2B' },
  { value: 'local_market', label: 'Local Market' },
  { value: 'global_market', label: 'Global Market' }
];

const engagementModelOptions: SelectOption[] = [
  { value: 'monthly_retainer', label: 'Monthly Retainer' },
  { value: 'project_based', label: 'Project Based' },
  { value: 'performance_based', label: 'Performance Based' },
  { value: 'hybrid', label: 'Hybrid Model' }
];

const deliverablesModelOptions: SelectOption[] = [
  { value: 'fixed_scope', label: 'Fixed Scope' },
  { value: 'flexible_scope', label: 'Flexible Scope' },
  { value: 'campaign_wise', label: 'Campaign-wise Deliverables' }
];

const yesNoOptions: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const reportingFrequencyOptions: SelectOption[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Bi-weekly' },
  { value: 'monthly', label: 'Monthly' }
];

const communicationChannelOptions: SelectOption[] = [
  { value: 'email', label: 'Email' },
  { value: 'chat', label: 'Chat' },
  { value: 'video_call', label: 'Video Call' },
  { value: 'mixed', label: 'Mixed Channels' }
];

const taxClassOptions: SelectOption[] = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

const AddDigitalMarketingServicesPage: FC<AddDigitalMarketingServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<DigitalMarketingFormData>({
    resolver: zodResolver(digitalMarketingServiceSchema),
    defaultValues: {
      marketingServiceType: '',
      campaignObjective: '',
      targetPlatform: 'multi_platform',
      targetAudienceType: 'b2c',
      engagementModel: 'monthly_retainer',
      deliverablesModel: 'fixed_scope',
      adManagementIncluded: 'yes',
      contentCreationIncluded: 'yes',
      seoIncluded: 'no',
      reportingFrequency: 'weekly',
      expectedKickoffDays: 3,
      minimumContractMonths: 3,
      communicationChannel: 'mixed',
      accountManagerProvided: 'yes',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: DigitalMarketingFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'online_service',
        sellerSubType: 'digital_marketing',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Digital Marketing Service Payload:', payload);
      toast.success('Digital marketing service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add digital marketing service');
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalid = (): void => {
    toast.error('Please fill all required fields correctly');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="max-w-7xl mx-auto py-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Add Digital Marketing Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Online Service Provider • Subcategory: Digital Marketing
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Digital Marketing Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Marketing Service Type *" options={marketingServiceTypeOptions} {...register('marketingServiceType')} error={errors.marketingServiceType?.message} />
          <FormSelect label="Campaign Objective *" options={campaignObjectiveOptions} {...register('campaignObjective')} error={errors.campaignObjective?.message} />
          <FormSelect label="Target Platform *" options={targetPlatformOptions} {...register('targetPlatform')} error={errors.targetPlatform?.message} />
          <FormSelect label="Target Audience Type *" options={targetAudienceTypeOptions} {...register('targetAudienceType')} error={errors.targetAudienceType?.message} />
          <FormSelect label="Engagement Model *" options={engagementModelOptions} {...register('engagementModel')} error={errors.engagementModel?.message} />
          <FormSelect label="Deliverables Model *" options={deliverablesModelOptions} {...register('deliverablesModel')} error={errors.deliverablesModel?.message} />
          <FormSelect label="Ad Management Included *" options={yesNoOptions} {...register('adManagementIncluded')} error={errors.adManagementIncluded?.message} />
          <FormSelect label="Content Creation Included *" options={yesNoOptions} {...register('contentCreationIncluded')} error={errors.contentCreationIncluded?.message} />
          <FormSelect label="SEO Included *" options={yesNoOptions} {...register('seoIncluded')} error={errors.seoIncluded?.message} />
          <FormSelect label="Reporting Frequency *" options={reportingFrequencyOptions} {...register('reportingFrequency')} error={errors.reportingFrequency?.message} />
          <FormInput type="number" label="Expected Kickoff (Days) *" {...register('expectedKickoffDays', { valueAsNumber: true })} error={errors.expectedKickoffDays?.message} />
          <FormInput type="number" label="Minimum Contract (Months) *" {...register('minimumContractMonths', { valueAsNumber: true })} error={errors.minimumContractMonths?.message} />
          <FormSelect label="Communication Channel *" options={communicationChannelOptions} {...register('communicationChannel')} error={errors.communicationChannel?.message} />
          <FormSelect label="Account Manager Provided *" options={yesNoOptions} {...register('accountManagerProvided')} error={errors.accountManagerProvided?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe campaign strategies, reporting metrics, success indicators, and support offerings..."
        />
        {errors.description && <p className="mt-1.5 text-sm text-red-600">{errors.description.message}</p>}
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Service Images</h2>
        <ProductImagesField label="Service Images" value={images} onChange={handleImagesChange} />
      </div>

      {isDirty && (
        <div className="fixed bottom-6 right-6 bg-white border border-yellow-200 shadow-lg rounded-lg p-3">
          <p className="text-sm text-gray-700">You have unsaved changes</p>
        </div>
      )}
    </form>
  );
};

export default AddDigitalMarketingServicesPage;
