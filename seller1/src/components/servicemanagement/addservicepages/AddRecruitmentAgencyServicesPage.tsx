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

interface AddRecruitmentAgencyServicesPageProps {
  editPayload?: EditPayload;
}

// Zod schema
const recruitmentAgencyServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  agencyModel: z.string().min(1, 'Please select agency model'),
  primaryHiringFocus: z.string().min(1, 'Please select primary hiring focus'),
  secondaryHiringFocus: z.string().min(1, 'Please select secondary hiring focus'),
  hiringRegion: z.string().min(1, 'Please select hiring region'),
  targetClientType: z.string().min(1, 'Please select target client type'),
  recruiterTeamSize: z.number().int().min(1, 'Recruiter team size must be at least 1'),
  yearsInOperation: z.number().int().min(0, 'Years in operation cannot be negative'),
  sourcingIncluded: z.string().min(1, 'Please select sourcing option'),
  screeningIncluded: z.string().min(1, 'Please select screening option'),
  interviewCoordinationIncluded: z.string().min(1, 'Please select interview coordination option'),
  backgroundCheckIncluded: z.string().min(1, 'Please select background check option'),
  onboardingSupportIncluded: z.string().min(1, 'Please select onboarding support option'),
  replacementGuaranteeIncluded: z.string().min(1, 'Please select replacement guarantee option'),
  averageTimeToHireDays: z.number().int().min(1, 'Time to hire must be at least 1 day'),
  replacementGuaranteeDays: z.number().int().min(0, 'Replacement guarantee cannot be negative'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  monthlyRetainerFee: z.number().min(0, 'Monthly retainer fee cannot be negative').optional(),
  perHireFee: z.number().min(0, 'Per hire fee cannot be negative').optional(),
  successFeePercentage: z.number().min(0, 'Success fee cannot be negative').max(100, 'Success fee cannot exceed 100%').optional(),
  rushHiringSurcharge: z.number().min(0, 'Rush hiring surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type RecruitmentAgencyFormData = z.infer<typeof recruitmentAgencyServiceSchema>;

// Options
const agencyModelOptions: SelectOption[] = [
  { value: 'executive_search', label: 'Executive Search Agency' },
  { value: 'staffing_partner', label: 'Staffing Partner Agency' },
  { value: 'volume_hiring', label: 'Volume Hiring Agency' },
  { value: 'specialist_recruitment', label: 'Specialist Recruitment Agency' },
  { value: 'rpo_provider', label: 'RPO Provider' }
];

const hiringFocusOptions: SelectOption[] = [
  { value: 'technology_roles', label: 'Technology Roles' },
  { value: 'sales_marketing_roles', label: 'Sales & Marketing Roles' },
  { value: 'operations_roles', label: 'Operations Roles' },
  { value: 'finance_hr_roles', label: 'Finance & HR Roles' },
  { value: 'leadership_roles', label: 'Leadership Roles' },
  { value: 'mixed_roles', label: 'Mixed Roles' }
];

const hiringRegionOptions: SelectOption[] = [
  { value: 'local', label: 'Local' },
  { value: 'national', label: 'National' },
  { value: 'international', label: 'International' }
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
const AddRecruitmentAgencyServicesPage: FC<AddRecruitmentAgencyServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<RecruitmentAgencyFormData>({
    resolver: zodResolver(recruitmentAgencyServiceSchema),
    defaultValues: {
      agencyModel: '',
      primaryHiringFocus: '',
      secondaryHiringFocus: '',
      hiringRegion: 'national',
      targetClientType: 'smb',
      recruiterTeamSize: 5,
      yearsInOperation: 0,
      sourcingIncluded: 'yes',
      screeningIncluded: 'yes',
      interviewCoordinationIncluded: 'yes',
      backgroundCheckIncluded: 'no',
      onboardingSupportIncluded: 'yes',
      replacementGuaranteeIncluded: 'yes',
      averageTimeToHireDays: 21,
      replacementGuaranteeDays: 30,
      responseSlaHours: 8,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: RecruitmentAgencyFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'agency',
        sellerSubType: 'recruitment',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Recruitment Agency Service Payload:', payload);
      toast.success('Recruitment agency service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add recruitment agency service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Recruitment Agency Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Agency • Subcategory: Recruitment
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Recruitment Agency Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Agency Model *" options={agencyModelOptions} {...register('agencyModel')} error={errors.agencyModel?.message} />
          <FormSelect label="Primary Hiring Focus *" options={hiringFocusOptions} {...register('primaryHiringFocus')} error={errors.primaryHiringFocus?.message} />
          <FormSelect label="Secondary Hiring Focus *" options={hiringFocusOptions} {...register('secondaryHiringFocus')} error={errors.secondaryHiringFocus?.message} />
          <FormSelect label="Hiring Region *" options={hiringRegionOptions} {...register('hiringRegion')} error={errors.hiringRegion?.message} />
          <FormSelect label="Target Client Type *" options={targetClientTypeOptions} {...register('targetClientType')} error={errors.targetClientType?.message} />
          <FormInput type="number" label="Recruiter Team Size *" {...register('recruiterTeamSize', { valueAsNumber: true })} error={errors.recruiterTeamSize?.message} />
          <FormInput type="number" label="Years in Operation *" {...register('yearsInOperation', { valueAsNumber: true })} error={errors.yearsInOperation?.message} />
          <FormSelect label="Sourcing Included *" options={yesNoOptions} {...register('sourcingIncluded')} error={errors.sourcingIncluded?.message} />
          <FormSelect label="Screening Included *" options={yesNoOptions} {...register('screeningIncluded')} error={errors.screeningIncluded?.message} />
          <FormSelect label="Interview Coordination Included *" options={yesNoOptions} {...register('interviewCoordinationIncluded')} error={errors.interviewCoordinationIncluded?.message} />
          <FormSelect label="Background Check Included *" options={yesNoOptions} {...register('backgroundCheckIncluded')} error={errors.backgroundCheckIncluded?.message} />
          <FormSelect label="Onboarding Support Included *" options={yesNoOptions} {...register('onboardingSupportIncluded')} error={errors.onboardingSupportIncluded?.message} />
          <FormSelect label="Replacement Guarantee Included *" options={yesNoOptions} {...register('replacementGuaranteeIncluded')} error={errors.replacementGuaranteeIncluded?.message} />
          <FormInput type="number" label="Average Time to Hire (Days) *" {...register('averageTimeToHireDays', { valueAsNumber: true })} error={errors.averageTimeToHireDays?.message} />
          <FormInput type="number" label="Replacement Guarantee (Days) *" {...register('replacementGuaranteeDays', { valueAsNumber: true })} error={errors.replacementGuaranteeDays?.message} />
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
          placeholder="Describe recruitment process, candidate quality metrics, filling timeline, guarantee terms, and client support..."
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

export default AddRecruitmentAgencyServicesPage;
