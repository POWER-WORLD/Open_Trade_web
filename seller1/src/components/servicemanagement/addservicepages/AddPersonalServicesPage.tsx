'use client';
import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { RichTextEditor } from '@/components/ui/rich-text-editor';

const { useForm } = require('react-hook-form');

const personalServicesSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  personalServiceCategory: z.string().min(1, 'Please select a personal service category'),
  targetAudience: z.string().min(1, 'Please select target audience'),
  serviceMode: z.string().min(1, 'Please select service mode'),
  experienceYears: z.number().int().min(0, 'Experience cannot be negative'),
  certifications: z.string().min(2, 'Please provide certification or qualification details'),
  serviceDurationMinutes: z.number().int().min(15, 'Service duration must be at least 15 minutes'),
  appointmentRequired: z.string().min(1, 'Please select appointment requirement'),
  operatingDays: z.string().min(1, 'Please select operating days'),
  operatingHours: z.string().min(3, 'Operating hours are required'),
  serviceLocationType: z.string().min(1, 'Please select service location type'),
  baseFee: z.number().min(0, 'Base fee cannot be negative').optional(),
  packagePrice: z.number().min(0, 'Package price cannot be negative').optional(),
  homeVisitAvailable: z.string().min(1, 'Please select home visit availability'),
  cancellationWindowHours: z.number().int().min(0, 'Cancellation window cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

const personalServiceCategoryOptions = [
  { value: 'beauty_grooming', label: 'Beauty & Grooming' },
  { value: 'fitness_training', label: 'Fitness Training' },
  { value: 'wellness_therapy', label: 'Wellness & Therapy' },
  { value: 'home_tutoring', label: 'Home Tutoring' },
  { value: 'elderly_care', label: 'Elderly Care' },
  { value: 'child_care', label: 'Child Care Services' }
];

const targetAudienceOptions = [
  { value: 'men', label: 'Men' },
  { value: 'women', label: 'Women' },
  { value: 'kids', label: 'Kids' },
  { value: 'all', label: 'All' }
];

const serviceModeOptions = [
  { value: 'in_person', label: 'In-person' },
  { value: 'online', label: 'Online Session' },
  { value: 'hybrid', label: 'Hybrid (In-person + Online)' }
];

const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const operatingDaysOptions = [
  { value: 'weekdays', label: 'Weekdays (Mon-Fri)' },
  { value: 'all_week', label: 'All Days (Mon-Sun)' },
  { value: 'weekend_only', label: 'Weekend Only' }
];

const serviceLocationTypeOptions = [
  { value: 'provider_location', label: 'At Provider Location' },
  { value: 'client_location', label: 'At Client Location' },
  { value: 'both', label: 'Both Locations' }
];

const taxClassOptions = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

interface AddPersonalServicesPageProps {
  editPayload?: any;
  isEditMode?: boolean;
}

const AddPersonalServicesPage: React.FC<AddPersonalServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const ButtonAny: any = Button as any;
  const RichTextEditorAny: any = RichTextEditor as any;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(personalServicesSchema),
    defaultValues: {
      personalServiceCategory: '',
      targetAudience: 'all',
      serviceMode: 'in_person',
      experienceYears: 0,
      serviceDurationMinutes: 60,
      appointmentRequired: 'yes',
      operatingDays: '',
      serviceLocationType: '',
      homeVisitAvailable: 'no',
      description: ''
    }
  });

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'local_service',
        sellerSubType: 'personal_services',
        ...data
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Personal Services Payload:', payload);
      toast.success('Personal service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add personal service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Personal Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Local Service Provider • Subcategory: Personal Services
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Personal Service'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message as string} />
          <FormSelect label="Personal Service Category *" options={personalServiceCategoryOptions} {...register('personalServiceCategory')} error={errors.personalServiceCategory?.message as string} />
          <FormSelect label="Target Audience *" options={targetAudienceOptions} {...register('targetAudience')} error={errors.targetAudience?.message as string} />
          <FormSelect label="Service Mode *" options={serviceModeOptions} {...register('serviceMode')} error={errors.serviceMode?.message as string} />
          <FormInput type="number" label="Experience (Years) *" {...register('experienceYears', { valueAsNumber: true })} error={errors.experienceYears?.message as string} />
          <FormInput label="Certifications / Qualifications *" placeholder="e.g. Certified Nutrition Coach" {...register('certifications')} error={errors.certifications?.message as string} />
          <FormInput type="number" label="Service Duration (Minutes) *" {...register('serviceDurationMinutes', { valueAsNumber: true })} error={errors.serviceDurationMinutes?.message as string} />
          <FormSelect label="Appointment Required *" options={yesNoOptions} {...register('appointmentRequired')} error={errors.appointmentRequired?.message as string} />
          <FormSelect label="Operating Days *" options={operatingDaysOptions} {...register('operatingDays')} error={errors.operatingDays?.message as string} />
          <FormInput label="Operating Hours *" placeholder="e.g. 10:00 AM - 8:00 PM" {...register('operatingHours')} error={errors.operatingHours?.message as string} />
          <FormSelect label="Service Location Type *" options={serviceLocationTypeOptions} {...register('serviceLocationType')} error={errors.serviceLocationType?.message as string} />
          <FormSelect label="Home Visit Available *" options={yesNoOptions} {...register('homeVisitAvailable')} error={errors.homeVisitAvailable?.message as string} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe service flow, what is included, exclusions, preparation needed, and outcomes..."
        />
        {errors.description && <p className="mt-1.5 text-sm text-red-600">{errors.description.message as string}</p>}
      </div>

      {isDirty && (
        <div className="fixed bottom-6 right-6 bg-white border border-yellow-200 shadow-lg rounded-lg p-3">
          <p className="text-sm text-gray-700">You have unsaved changes</p>
        </div>
      )}
    </form>
  );
};

export default AddPersonalServicesPage;
