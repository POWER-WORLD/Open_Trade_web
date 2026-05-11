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

interface AddVirtualAssistanceServicesPageProps {
  editPayload?: EditPayload;
}

// Zod schema
const virtualAssistanceServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  vaSpecialization: z.string().min(1, 'Please select VA specialization'),
  supportType: z.string().min(1, 'Please select support type'),
  industryFocus: z.string().min(1, 'Please select industry focus'),
  timezoneCoverage: z.string().min(1, 'Please select timezone coverage'),
  availabilityModel: z.string().min(1, 'Please select availability model'),
  responseSlaHours: z.number().min(0.5, 'Response SLA must be at least 0.5 hours'),
  turnaroundHours: z.number().int().min(1, 'Turnaround should be at least 1 hour'),
  communicationChannels: z.string().min(1, 'Please select communication channel'),
  toolsProficiency: z.string().min(2, 'Please provide tools proficiency details'),
  languageProficiency: z.string().min(2, 'Please provide language proficiency'),
  confidentialityAgreement: z.string().min(1, 'Please select NDA/confidentiality option'),
  weekendSupport: z.string().min(1, 'Please select weekend support option'),
  revisionsIncluded: z.number().int().min(0, 'Revisions included cannot be negative'),
  hourlyRate: z.number().min(0, 'Hourly rate cannot be negative').optional(),
  monthlyRetainerFee: z.number().min(0, 'Monthly retainer cannot be negative').optional(),
  urgentTaskSurcharge: z.number().min(0, 'Urgent task surcharge cannot be negative').optional(),
  minimumBillingHours: z.number().min(0, 'Minimum billing hours cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type VirtualAssistanceFormData = z.infer<typeof virtualAssistanceServiceSchema>;

// Options
const vaSpecializationOptions: SelectOption[] = [
  { value: 'admin_support', label: 'Administrative Support' },
  { value: 'email_calendar_management', label: 'Email & Calendar Management' },
  { value: 'customer_support', label: 'Customer Support' },
  { value: 'data_entry_research', label: 'Data Entry & Research' },
  { value: 'ecommerce_operations', label: 'E-commerce Operations' },
  { value: 'social_media_assistance', label: 'Social Media Assistance' }
];

const supportTypeOptions: SelectOption[] = [
  { value: 'task_based', label: 'Task-based Support' },
  { value: 'ongoing_support', label: 'Ongoing Support' },
  { value: 'project_support', label: 'Project Support' },
  { value: 'dedicated_assistant', label: 'Dedicated Assistant' }
];

const industryFocusOptions: SelectOption[] = [
  { value: 'general', label: 'General' },
  { value: 'startup', label: 'Startup' },
  { value: 'real_estate', label: 'Real Estate' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'ecommerce', label: 'E-commerce' },
  { value: 'finance', label: 'Finance' }
];

const timezoneCoverageOptions: SelectOption[] = [
  { value: 'ist_only', label: 'IST Only' },
  { value: 'us_timezone', label: 'US Timezone' },
  { value: 'europe_timezone', label: 'Europe Timezone' },
  { value: 'multi_timezone', label: 'Multi-timezone Coverage' }
];

const availabilityModelOptions: SelectOption[] = [
  { value: 'business_hours', label: 'Business Hours' },
  { value: 'extended_hours', label: 'Extended Hours' },
  { value: '24x7_rotational', label: '24x7 Rotational' }
];

const communicationChannelsOptions: SelectOption[] = [
  { value: 'email', label: 'Email' },
  { value: 'chat_tools', label: 'Chat Tools (Slack/Teams)' },
  { value: 'video_calls', label: 'Video Calls' },
  { value: 'mixed', label: 'Mixed Channels' }
];

const yesNoOptions: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const taxClassOptions: SelectOption[] = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

// Component
const AddVirtualAssistanceServicesPage: FC<AddVirtualAssistanceServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<VirtualAssistanceFormData>({
    resolver: zodResolver(virtualAssistanceServiceSchema),
    defaultValues: {
      vaSpecialization: '',
      supportType: '',
      industryFocus: 'general',
      timezoneCoverage: 'ist_only',
      availabilityModel: 'business_hours',
      responseSlaHours: 2,
      turnaroundHours: 24,
      communicationChannels: 'mixed',
      confidentialityAgreement: 'yes',
      weekendSupport: 'no',
      revisionsIncluded: 1,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: VirtualAssistanceFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'online_service',
        sellerSubType: 'virtual_assistance',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Virtual Assistance Service Payload:', payload);
      toast.success('Virtual assistance service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add virtual assistance service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Virtual Assistance Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Online Service Provider • Subcategory: Virtual Assistance
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Virtual Assistance Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="VA Specialization *" options={vaSpecializationOptions} {...register('vaSpecialization')} error={errors.vaSpecialization?.message} />
          <FormSelect label="Support Type *" options={supportTypeOptions} {...register('supportType')} error={errors.supportType?.message} />
          <FormSelect label="Industry Focus *" options={industryFocusOptions} {...register('industryFocus')} error={errors.industryFocus?.message} />
          <FormSelect label="Timezone Coverage *" options={timezoneCoverageOptions} {...register('timezoneCoverage')} error={errors.timezoneCoverage?.message} />
          <FormSelect label="Availability Model *" options={availabilityModelOptions} {...register('availabilityModel')} error={errors.availabilityModel?.message} />
          <FormInput type="number" step="0.5" label="Response SLA (Hours) *" {...register('responseSlaHours', { valueAsNumber: true })} error={errors.responseSlaHours?.message} />
          <FormInput type="number" label="Turnaround (Hours) *" {...register('turnaroundHours', { valueAsNumber: true })} error={errors.turnaroundHours?.message} />
          <FormSelect label="Communication Channels *" options={communicationChannelsOptions} {...register('communicationChannels')} error={errors.communicationChannels?.message} />
          <FormInput label="Tools Proficiency *" placeholder="e.g. Google Workspace, Notion, Trello" {...register('toolsProficiency')} error={errors.toolsProficiency?.message} />
          <FormInput label="Language Proficiency *" placeholder="e.g. English, Hindi" {...register('languageProficiency')} error={errors.languageProficiency?.message} />
          <FormSelect label="Confidentiality Agreement (NDA) *" options={yesNoOptions} {...register('confidentialityAgreement')} error={errors.confidentialityAgreement?.message} />
          <FormSelect label="Weekend Support *" options={yesNoOptions} {...register('weekendSupport')} error={errors.weekendSupport?.message} />
          <FormInput type="number" label="Revisions Included *" {...register('revisionsIncluded', { valueAsNumber: true })} error={errors.revisionsIncluded?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe task scope, SLAs, tool stack, reporting frequency, and exclusions..."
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

export default AddVirtualAssistanceServicesPage;
