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

interface AddStartupConsultingServicesPageProps {
  editPayload?: EditPayload;
}

// Zod schema
const startupConsultingServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  consultingModel: z.string().min(1, 'Please select consulting model'),
  primaryConsultingArea: z.string().min(1, 'Please select primary consulting area'),
  secondaryConsultingArea: z.string().min(1, 'Please select secondary consulting area'),
  startupStageFocus: z.string().min(1, 'Please select startup stage focus'),
  serviceRegion: z.string().min(1, 'Please select service region'),
  targetClientType: z.string().min(1, 'Please select target client type'),
  consultantTeamSize: z.number().int().min(1, 'Consultant team size must be at least 1'),
  yearsInOperation: z.number().int().min(0, 'Years in operation cannot be negative'),
  marketValidationIncluded: z.string().min(1, 'Please select market validation option'),
  productStrategyIncluded: z.string().min(1, 'Please select product strategy option'),
  goToMarketIncluded: z.string().min(1, 'Please select GTM option'),
  fundraisingReadinessIncluded: z.string().min(1, 'Please select fundraising readiness option'),
  investorDeckIncluded: z.string().min(1, 'Please select investor deck option'),
  financialModelIncluded: z.string().min(1, 'Please select financial model option'),
  mentorshipIncluded: z.string().min(1, 'Please select mentorship option'),
  averageEngagementWeeks: z.number().int().min(1, 'Engagement duration must be at least 1 week'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  monthlyRetainerFee: z.number().min(0, 'Monthly retainer fee cannot be negative').optional(),
  startupDiagnosticFee: z.number().min(0, 'Startup diagnostic fee cannot be negative').optional(),
  pitchReadinessPackageFee: z.number().min(0, 'Pitch readiness package fee cannot be negative').optional(),
  rushAdvisorySurcharge: z.number().min(0, 'Rush advisory surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type StartupConsultingFormData = z.infer<typeof startupConsultingServiceSchema>;

// Options
const consultingModelOptions: SelectOption[] = [
  { value: 'advisory_retainer', label: 'Advisory Retainer' },
  { value: 'program_based_consulting', label: 'Program-Based Consulting' },
  { value: 'fractional_leadership', label: 'Fractional Leadership Model' },
  { value: 'cohort_enablement', label: 'Cohort Enablement Model' },
  { value: 'hybrid_model', label: 'Hybrid Model' }
];

const consultingAreaOptions: SelectOption[] = [
  { value: 'idea_validation', label: 'Idea Validation' },
  { value: 'product_market_fit', label: 'Product-Market Fit' },
  { value: 'go_to_market_strategy', label: 'Go-to-Market Strategy' },
  { value: 'fundraising_readiness', label: 'Fundraising Readiness' },
  { value: 'scaling_operations', label: 'Scaling Operations' },
  { value: 'founder_enablement', label: 'Founder Enablement' }
];

const startupStageOptions: SelectOption[] = [
  { value: 'idea_stage', label: 'Idea Stage' },
  { value: 'pre_seed_seed', label: 'Pre-Seed / Seed' },
  { value: 'series_a', label: 'Series A' },
  { value: 'growth_stage', label: 'Growth Stage' },
  { value: 'mixed_stages', label: 'Mixed Stages' }
];

const serviceRegionOptions: SelectOption[] = [
  { value: 'local', label: 'Local' },
  { value: 'national', label: 'National' },
  { value: 'global', label: 'Global' }
];

const targetClientTypeOptions: SelectOption[] = [
  { value: 'solo_founder', label: 'Solo Founder' },
  { value: 'early_team', label: 'Early Team Startup' },
  { value: 'funded_startup', label: 'Funded Startup' },
  { value: 'startup_studio', label: 'Startup Studio' },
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
const AddStartupConsultingServicesPage: FC<AddStartupConsultingServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<StartupConsultingFormData>({
    resolver: zodResolver(startupConsultingServiceSchema),
    defaultValues: {
      consultingModel: '',
      primaryConsultingArea: '',
      secondaryConsultingArea: '',
      startupStageFocus: 'pre_seed_seed',
      serviceRegion: 'national',
      targetClientType: 'early_team',
      consultantTeamSize: 3,
      yearsInOperation: 0,
      marketValidationIncluded: 'yes',
      productStrategyIncluded: 'yes',
      goToMarketIncluded: 'yes',
      fundraisingReadinessIncluded: 'yes',
      investorDeckIncluded: 'yes',
      financialModelIncluded: 'yes',
      mentorshipIncluded: 'yes',
      averageEngagementWeeks: 6,
      responseSlaHours: 8,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: StartupConsultingFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'consulting_firm',
        sellerSubType: 'startup_consulting',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Startup Consulting Service Payload:', payload);
      toast.success('Startup consulting service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add startup consulting service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Startup Consulting Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Consulting Firm • Subcategory: Startup Consulting
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Startup Consulting Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Consulting Model *" options={consultingModelOptions} {...register('consultingModel')} error={errors.consultingModel?.message} />
          <FormSelect label="Primary Consulting Area *" options={consultingAreaOptions} {...register('primaryConsultingArea')} error={errors.primaryConsultingArea?.message} />
          <FormSelect label="Secondary Consulting Area *" options={consultingAreaOptions} {...register('secondaryConsultingArea')} error={errors.secondaryConsultingArea?.message} />
          <FormSelect label="Startup Stage Focus *" options={startupStageOptions} {...register('startupStageFocus')} error={errors.startupStageFocus?.message} />
          <FormSelect label="Service Region *" options={serviceRegionOptions} {...register('serviceRegion')} error={errors.serviceRegion?.message} />
          <FormSelect label="Target Client Type *" options={targetClientTypeOptions} {...register('targetClientType')} error={errors.targetClientType?.message} />
          <FormInput type="number" label="Consultant Team Size *" {...register('consultantTeamSize', { valueAsNumber: true })} error={errors.consultantTeamSize?.message} />
          <FormInput type="number" label="Years in Operation *" {...register('yearsInOperation', { valueAsNumber: true })} error={errors.yearsInOperation?.message} />
          <FormSelect label="Market Validation Included *" options={yesNoOptions} {...register('marketValidationIncluded')} error={errors.marketValidationIncluded?.message} />
          <FormSelect label="Product Strategy Included *" options={yesNoOptions} {...register('productStrategyIncluded')} error={errors.productStrategyIncluded?.message} />
          <FormSelect label="Go-to-Market Included *" options={yesNoOptions} {...register('goToMarketIncluded')} error={errors.goToMarketIncluded?.message} />
          <FormSelect label="Fundraising Readiness Included *" options={yesNoOptions} {...register('fundraisingReadinessIncluded')} error={errors.fundraisingReadinessIncluded?.message} />
          <FormSelect label="Investor Deck Included *" options={yesNoOptions} {...register('investorDeckIncluded')} error={errors.investorDeckIncluded?.message} />
          <FormSelect label="Financial Model Included *" options={yesNoOptions} {...register('financialModelIncluded')} error={errors.financialModelIncluded?.message} />
          <FormSelect label="Mentorship Included *" options={yesNoOptions} {...register('mentorshipIncluded')} error={errors.mentorshipIncluded?.message} />
          <FormInput type="number" label="Average Engagement (Weeks) *" {...register('averageEngagementWeeks', { valueAsNumber: true })} error={errors.averageEngagementWeeks?.message} />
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
          placeholder="Describe startup advisory approach, stage-specific support, investor readiness workflow, deliverables, and exclusions..."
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

export default AddStartupConsultingServicesPage;
