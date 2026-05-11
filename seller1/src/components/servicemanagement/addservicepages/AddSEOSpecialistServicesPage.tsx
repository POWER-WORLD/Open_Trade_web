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

interface AddSEOSpecialistServicesPageProps {
  editPayload?: EditPayload;
}

// Zod schema
const seoSpecialistServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  seoServiceType: z.string().min(1, 'Please select SEO service type'),
  targetWebsiteType: z.string().min(1, 'Please select target website type'),
  targetIndustry: z.string().min(1, 'Please select target industry'),
  targetMarket: z.string().min(1, 'Please select target market'),
  expertiseLevel: z.string().min(1, 'Please select expertise level'),
  yearsOfExperience: z.number().int().min(0, 'Experience cannot be negative'),
  keywordResearchIncluded: z.string().min(1, 'Please select keyword research option'),
  onPageSeoIncluded: z.string().min(1, 'Please select on-page SEO option'),
  technicalSeoIncluded: z.string().min(1, 'Please select technical SEO option'),
  offPageSeoIncluded: z.string().min(1, 'Please select off-page SEO option'),
  backlinkBuildingIncluded: z.string().min(1, 'Please select backlink building option'),
  contentOptimizationIncluded: z.string().min(1, 'Please select content optimization option'),
  localSeoIncluded: z.string().min(1, 'Please select local SEO option'),
  seoAuditIncluded: z.string().min(1, 'Please select SEO audit option'),
  reportingFrequency: z.string().min(1, 'Please select reporting frequency'),
  expectedResultTimelineMonths: z.number().int().min(1, 'Result timeline must be at least 1 month'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  monthlyRetainerFee: z.number().min(0, 'Monthly retainer fee cannot be negative').optional(),
  oneTimeAuditFee: z.number().min(0, 'One-time audit fee cannot be negative').optional(),
  backlinkPackageFee: z.number().min(0, 'Backlink package fee cannot be negative').optional(),
  rushOptimizationSurcharge: z.number().min(0, 'Rush optimization surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type SEOSpecialistFormData = z.infer<typeof seoSpecialistServiceSchema>;

// Options
const seoServiceTypeOptions: SelectOption[] = [
  { value: 'complete_seo_management', label: 'Complete SEO Management' },
  { value: 'onpage_seo', label: 'On-page SEO' },
  { value: 'technical_seo', label: 'Technical SEO' },
  { value: 'offpage_link_building', label: 'Off-page & Link Building' },
  { value: 'local_seo', label: 'Local SEO' },
  { value: 'seo_audit_consulting', label: 'SEO Audit & Consulting' }
];

const targetWebsiteTypeOptions: SelectOption[] = [
  { value: 'business_website', label: 'Business Website' },
  { value: 'ecommerce_website', label: 'E-commerce Website' },
  { value: 'blog_media_site', label: 'Blog / Media Site' },
  { value: 'saas_platform', label: 'SaaS Platform' },
  { value: 'local_business_site', label: 'Local Business Site' }
];

const targetIndustryOptions: SelectOption[] = [
  { value: 'technology', label: 'Technology' },
  { value: 'ecommerce', label: 'E-commerce' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'finance', label: 'Finance' },
  { value: 'education', label: 'Education' },
  { value: 'general', label: 'General' }
];

const targetMarketOptions: SelectOption[] = [
  { value: 'local', label: 'Local' },
  { value: 'national', label: 'National' },
  { value: 'international', label: 'International' }
];

const expertiseLevelOptions: SelectOption[] = [
  { value: 'junior', label: 'Junior' },
  { value: 'mid_level', label: 'Mid-level' },
  { value: 'senior', label: 'Senior' },
  { value: 'expert', label: 'Expert' }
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
const AddSEOSpecialistServicesPage: FC<AddSEOSpecialistServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<SEOSpecialistFormData>({
    resolver: zodResolver(seoSpecialistServiceSchema),
    defaultValues: {
      seoServiceType: '',
      targetWebsiteType: '',
      targetIndustry: 'general',
      targetMarket: 'national',
      expertiseLevel: 'mid_level',
      yearsOfExperience: 0,
      keywordResearchIncluded: 'yes',
      onPageSeoIncluded: 'yes',
      technicalSeoIncluded: 'yes',
      offPageSeoIncluded: 'yes',
      backlinkBuildingIncluded: 'yes',
      contentOptimizationIncluded: 'yes',
      localSeoIncluded: 'no',
      seoAuditIncluded: 'yes',
      reportingFrequency: 'monthly',
      expectedResultTimelineMonths: 3,
      responseSlaHours: 8,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: SEOSpecialistFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'freelancer',
        sellerSubType: 'seo_specialist',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('SEO Specialist Service Payload:', payload);
      toast.success('SEO specialist service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add SEO specialist service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add SEO Specialist Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Freelancer • Subcategory: SEO Specialist
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save SEO Specialist Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="SEO Service Type *" options={seoServiceTypeOptions} {...register('seoServiceType')} error={errors.seoServiceType?.message} />
          <FormSelect label="Target Website Type *" options={targetWebsiteTypeOptions} {...register('targetWebsiteType')} error={errors.targetWebsiteType?.message} />
          <FormSelect label="Target Industry *" options={targetIndustryOptions} {...register('targetIndustry')} error={errors.targetIndustry?.message} />
          <FormSelect label="Target Market *" options={targetMarketOptions} {...register('targetMarket')} error={errors.targetMarket?.message} />
          <FormSelect label="Expertise Level *" options={expertiseLevelOptions} {...register('expertiseLevel')} error={errors.expertiseLevel?.message} />
          <FormInput type="number" label="Years of Experience *" {...register('yearsOfExperience', { valueAsNumber: true })} error={errors.yearsOfExperience?.message} />
          <FormSelect label="Keyword Research Included *" options={yesNoOptions} {...register('keywordResearchIncluded')} error={errors.keywordResearchIncluded?.message} />
          <FormSelect label="On-page SEO Included *" options={yesNoOptions} {...register('onPageSeoIncluded')} error={errors.onPageSeoIncluded?.message} />
          <FormSelect label="Technical SEO Included *" options={yesNoOptions} {...register('technicalSeoIncluded')} error={errors.technicalSeoIncluded?.message} />
          <FormSelect label="Off-page SEO Included *" options={yesNoOptions} {...register('offPageSeoIncluded')} error={errors.offPageSeoIncluded?.message} />
          <FormSelect label="Backlink Building Included *" options={yesNoOptions} {...register('backlinkBuildingIncluded')} error={errors.backlinkBuildingIncluded?.message} />
          <FormSelect label="Content Optimization Included *" options={yesNoOptions} {...register('contentOptimizationIncluded')} error={errors.contentOptimizationIncluded?.message} />
          <FormSelect label="Local SEO Included *" options={yesNoOptions} {...register('localSeoIncluded')} error={errors.localSeoIncluded?.message} />
          <FormSelect label="SEO Audit Included *" options={yesNoOptions} {...register('seoAuditIncluded')} error={errors.seoAuditIncluded?.message} />
          <FormSelect label="Reporting Frequency *" options={reportingFrequencyOptions} {...register('reportingFrequency')} error={errors.reportingFrequency?.message} />
          <FormInput type="number" label="Expected Results Timeline (Months) *" {...register('expectedResultTimelineMonths', { valueAsNumber: true })} error={errors.expectedResultTimelineMonths?.message} />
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
          placeholder="Describe SEO workflow, KPIs, reporting method, timeline assumptions, and exclusions..."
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

export default AddSEOSpecialistServicesPage;
