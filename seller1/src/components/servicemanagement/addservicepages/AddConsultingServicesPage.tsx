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

interface AddConsultingServicesPageProps {
  editPayload?: EditPayload;
}

const consultingServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  consultingDomain: z.string().min(1, 'Please select consulting domain'),
  consultingType: z.string().min(1, 'Please select consulting type'),
  engagementModel: z.string().min(1, 'Please select engagement model'),
  targetClientType: z.string().min(1, 'Please select target client type'),
  serviceDeliveryMode: z.string().min(1, 'Please select service delivery mode'),
  experienceYears: z.number().int().min(0, 'Experience cannot be negative'),
  credentials: z.string().min(2, 'Please provide credentials or certifications'),
  averageSessionMinutes: z.number().int().min(15, 'Session duration must be at least 15 minutes'),
  turnaroundDays: z.number().int().min(1, 'Turnaround must be at least 1 day'),
  revisionRoundsIncluded: z.number().int().min(0, 'Revision rounds cannot be negative'),
  onboardingSupport: z.string().min(1, 'Please select onboarding support option'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  baseConsultationFee: z.number().min(0, 'Base consultation fee cannot be negative').optional(),
  packageFee: z.number().min(0, 'Package fee cannot be negative').optional(),
  hourlyRate: z.number().min(0, 'Hourly rate cannot be negative').optional(),
  cancellationWindowHours: z.number().int().min(0, 'Cancellation window cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type ConsultingFormData = z.infer<typeof consultingServiceSchema>;

const consultingDomainOptions: SelectOption[] = [
  { value: 'business_strategy', label: 'Business Strategy' },
  { value: 'operations', label: 'Operations' },
  { value: 'sales_growth', label: 'Sales & Growth' },
  { value: 'hr_people', label: 'HR & People' },
  { value: 'technology', label: 'Technology Consulting' },
  { value: 'financial_planning', label: 'Financial Planning' }
];

const consultingTypeOptions: SelectOption[] = [
  { value: 'advisory', label: 'Advisory' },
  { value: 'implementation', label: 'Implementation Support' },
  { value: 'audit_review', label: 'Audit & Review' },
  { value: 'mentoring', label: 'Mentoring' }
];

const engagementModelOptions: SelectOption[] = [
  { value: 'one_time', label: 'One-time Engagement' },
  { value: 'retainer_monthly', label: 'Monthly Retainer' },
  { value: 'project_based', label: 'Project Based' },
  { value: 'on_demand', label: 'On-demand Hours' }
];

const targetClientTypeOptions: SelectOption[] = [
  { value: 'individual', label: 'Individual' },
  { value: 'startup', label: 'Startup' },
  { value: 'sme', label: 'SME' },
  { value: 'enterprise', label: 'Enterprise' }
];

const serviceDeliveryModeOptions: SelectOption[] = [
  { value: 'video_call', label: 'Video Call' },
  { value: 'phone_call', label: 'Phone Call' },
  { value: 'email_async', label: 'Email / Async' },
  { value: 'hybrid', label: 'Hybrid' }
];

const yesNoOptions: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const communicationChannelOptions: SelectOption[] = [
  { value: 'email', label: 'Email' },
  { value: 'chat', label: 'Chat' },
  { value: 'video', label: 'Video Meeting' },
  { value: 'mixed', label: 'Mixed Channels' }
];

const taxClassOptions: SelectOption[] = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

const AddConsultingServicesPage: FC<AddConsultingServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<ConsultingFormData>({
    resolver: zodResolver(consultingServiceSchema),
    defaultValues: {
      consultingDomain: '',
      consultingType: '',
      engagementModel: '',
      targetClientType: 'sme',
      serviceDeliveryMode: 'video_call',
      experienceYears: 0,
      averageSessionMinutes: 60,
      turnaroundDays: 3,
      revisionRoundsIncluded: 1,
      onboardingSupport: 'yes',
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: ConsultingFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'online_service',
        sellerSubType: 'consulting',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Consulting Service Payload:', payload);
      toast.success('Consulting service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add consulting service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Consulting Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Online Service Provider • Subcategory: Consulting
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Consulting Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Consulting Domain *" options={consultingDomainOptions} {...register('consultingDomain')} error={errors.consultingDomain?.message} />
          <FormSelect label="Consulting Type *" options={consultingTypeOptions} {...register('consultingType')} error={errors.consultingType?.message} />
          <FormSelect label="Engagement Model *" options={engagementModelOptions} {...register('engagementModel')} error={errors.engagementModel?.message} />
          <FormSelect label="Target Client Type *" options={targetClientTypeOptions} {...register('targetClientType')} error={errors.targetClientType?.message} />
          <FormSelect label="Service Delivery Mode *" options={serviceDeliveryModeOptions} {...register('serviceDeliveryMode')} error={errors.serviceDeliveryMode?.message} />
          <FormInput type="number" label="Experience (Years) *" {...register('experienceYears', { valueAsNumber: true })} error={errors.experienceYears?.message} />
          <FormInput label="Credentials / Certifications *" {...register('credentials')} error={errors.credentials?.message} />
          <FormInput type="number" label="Avg Session (Minutes) *" {...register('averageSessionMinutes', { valueAsNumber: true })} error={errors.averageSessionMinutes?.message} />
          <FormInput type="number" label="Turnaround (Days) *" {...register('turnaroundDays', { valueAsNumber: true })} error={errors.turnaroundDays?.message} />
          <FormInput type="number" label="Revision Rounds Included *" {...register('revisionRoundsIncluded', { valueAsNumber: true })} error={errors.revisionRoundsIncluded?.message} />
          <FormSelect label="Onboarding Support *" options={yesNoOptions} {...register('onboardingSupport')} error={errors.onboardingSupport?.message} />
          <FormSelect label="Communication Channel *" options={communicationChannelOptions} {...register('communicationChannel')} error={errors.communicationChannel?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe consulting outcomes, methodology, deliverables, support scope, and exclusions..."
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

export default AddConsultingServicesPage;
