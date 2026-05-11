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

// Type definitions
interface EditPayload {
  images?: string[];
  [key: string]: any;
}

interface SelectOption {
  value: string;
  label: string;
}

interface AddMarketingAgencyServicesPageProps {
  editPayload?: EditPayload;
}

// Zod schema
const marketingAgencyServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  agencyModel: z.string().min(1, 'Please select agency model'),
  primarySpecialization: z.string().min(1, 'Please select primary specialization'),
  secondarySpecialization: z.string().min(1, 'Please select secondary specialization'),
  serviceRegion: z.string().min(1, 'Please select service region'),
  targetClientType: z.string().min(1, 'Please select target client type'),
  teamSize: z.number().int().min(1, 'Team size must be at least 1'),
  yearsInOperation: z.number().int().min(0, 'Years in operation cannot be negative'),
  accountManagerIncluded: z.string().min(1, 'Please select account manager option'),
  strategyPlanningIncluded: z.string().min(1, 'Please select strategy planning option'),
  creativeProductionIncluded: z.string().min(1, 'Please select creative production option'),
  paidAdsManagementIncluded: z.string().min(1, 'Please select paid ads management option'),
  socialMediaManagementIncluded: z.string().min(1, 'Please select social media management option'),
  seoIncluded: z.string().min(1, 'Please select SEO option'),
  emailMarketingIncluded: z.string().min(1, 'Please select email marketing option'),
  analyticsReportingIncluded: z.string().min(1, 'Please select analytics reporting option'),
  reportingFrequency: z.string().min(1, 'Please select reporting frequency'),
  averageOnboardingDays: z.number().int().min(1, 'Onboarding days must be at least 1'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  monthlyRetainerFee: z.number().min(0, 'Monthly retainer fee cannot be negative').optional(),
  campaignSetupFee: z.number().min(0, 'Campaign setup fee cannot be negative').optional(),
  performanceBonusPercentage: z.number().min(0, 'Performance bonus cannot be negative').max(100, 'Performance bonus cannot exceed 100%').optional(),
  rushCampaignSurcharge: z.number().min(0, 'Rush campaign surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type MarketingAgencyFormData = z.infer<typeof marketingAgencyServiceSchema>;

// Options
const agencyModelOptions: SelectOption[] = [
  { value: 'full_service', label: 'Full-Service Agency' },
  { value: 'performance_agency', label: 'Performance Agency' },
  { value: 'creative_agency', label: 'Creative Agency' },
  { value: 'growth_agency', label: 'Growth Agency' },
  { value: 'specialist_boutique', label: 'Specialist Boutique Agency' }
];

const specializationOptions: SelectOption[] = [
  { value: 'social_media', label: 'Social Media Marketing' },
  { value: 'paid_advertising', label: 'Paid Advertising (PPC)' },
  { value: 'content_marketing', label: 'Content Marketing' },
  { value: 'seo', label: 'SEO' },
  { value: 'email_crm', label: 'Email & CRM Marketing' },
  { value: 'branding', label: 'Branding & Positioning' }
];

const serviceRegionOptions: SelectOption[] = [
  { value: 'local', label: 'Local' },
  { value: 'national', label: 'National' },
  { value: 'global', label: 'Global' }
];

const targetClientTypeOptions: SelectOption[] = [
  { value: 'startup', label: 'Startup' },
  { value: 'smb', label: 'SMB' },
  { value: 'mid_market', label: 'Mid-Market' },
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'mixed', label: 'Mixed Client Portfolio' }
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

// Component
const AddMarketingAgencyServicesPage: FC<AddMarketingAgencyServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<MarketingAgencyFormData>({
    resolver: zodResolver(marketingAgencyServiceSchema),
    defaultValues: {
      agencyModel: '',
      primarySpecialization: '',
      secondarySpecialization: '',
      serviceRegion: 'national',
      targetClientType: 'smb',
      teamSize: 5,
      yearsInOperation: 0,
      accountManagerIncluded: 'yes',
      strategyPlanningIncluded: 'yes',
      creativeProductionIncluded: 'yes',
      paidAdsManagementIncluded: 'yes',
      socialMediaManagementIncluded: 'yes',
      seoIncluded: 'yes',
      emailMarketingIncluded: 'no',
      analyticsReportingIncluded: 'yes',
      reportingFrequency: 'monthly',
      averageOnboardingDays: 7,
      responseSlaHours: 8,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: MarketingAgencyFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'agency',
        sellerSubType: 'marketing',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Marketing Agency Service Payload:', payload);
      toast.success('Marketing agency service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add marketing agency service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Marketing Agency Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Agency • Subcategory: Marketing
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Marketing Agency Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Agency Model *" options={agencyModelOptions} {...register('agencyModel')} error={errors.agencyModel?.message} />
          <FormSelect label="Primary Specialization *" options={specializationOptions} {...register('primarySpecialization')} error={errors.primarySpecialization?.message} />
          <FormSelect label="Secondary Specialization *" options={specializationOptions} {...register('secondarySpecialization')} error={errors.secondarySpecialization?.message} />
          <FormSelect label="Service Region *" options={serviceRegionOptions} {...register('serviceRegion')} error={errors.serviceRegion?.message} />
          <FormSelect label="Target Client Type *" options={targetClientTypeOptions} {...register('targetClientType')} error={errors.targetClientType?.message} />
          <FormInput type="number" label="Team Size *" {...register('teamSize', { valueAsNumber: true })} error={errors.teamSize?.message} />
          <FormInput type="number" label="Years in Operation *" {...register('yearsInOperation', { valueAsNumber: true })} error={errors.yearsInOperation?.message} />
          <FormSelect label="Account Manager Included *" options={yesNoOptions} {...register('accountManagerIncluded')} error={errors.accountManagerIncluded?.message} />
          <FormSelect label="Strategy Planning Included *" options={yesNoOptions} {...register('strategyPlanningIncluded')} error={errors.strategyPlanningIncluded?.message} />
          <FormSelect label="Creative Production Included *" options={yesNoOptions} {...register('creativeProductionIncluded')} error={errors.creativeProductionIncluded?.message} />
          <FormSelect label="Paid Ads Management Included *" options={yesNoOptions} {...register('paidAdsManagementIncluded')} error={errors.paidAdsManagementIncluded?.message} />
          <FormSelect label="Social Media Management Included *" options={yesNoOptions} {...register('socialMediaManagementIncluded')} error={errors.socialMediaManagementIncluded?.message} />
          <FormSelect label="SEO Included *" options={yesNoOptions} {...register('seoIncluded')} error={errors.seoIncluded?.message} />
          <FormSelect label="Email Marketing Included *" options={yesNoOptions} {...register('emailMarketingIncluded')} error={errors.emailMarketingIncluded?.message} />
          <FormSelect label="Analytics Reporting Included *" options={yesNoOptions} {...register('analyticsReportingIncluded')} error={errors.analyticsReportingIncluded?.message} />
          <FormSelect label="Reporting Frequency *" options={reportingFrequencyOptions} {...register('reportingFrequency')} error={errors.reportingFrequency?.message} />
          <FormInput type="number" label="Average Onboarding (Days) *" {...register('averageOnboardingDays', { valueAsNumber: true })} error={errors.averageOnboardingDays?.message} />
          <FormInput type="number" step="1" label="Response SLA (Hours) *" {...register('responseSlaHours', { valueAsNumber: true })} error={errors.responseSlaHours?.message} />
          <FormSelect label="Communication Channel *" options={communicationChannelOptions} {...register('communicationChannel')} error={errors.communicationChannel?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe marketing approach, campaign workflows, reporting methodology, tools used, and support model..."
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

export default AddMarketingAgencyServicesPage;
