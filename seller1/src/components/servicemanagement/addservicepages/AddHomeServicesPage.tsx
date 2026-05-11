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

const homeServicesSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  homeServiceCategory: z.string().min(1, 'Please select a home service category'),
  serviceMode: z.string().min(1, 'Please select service mode'),
  serviceAreaType: z.string().min(1, 'Please select service area type'),
  serviceCoverage: z.string().min(2, 'Please enter service coverage area'),
  experienceYears: z.number().int().min(0, 'Experience cannot be negative'),
  responseTimeHours: z.number().min(0.5, 'Response time must be at least 0.5 hour'),
  operatingDays: z.string().min(1, 'Please select operating days'),
  operatingHours: z.string().min(3, 'Operating hours are required'),
  visitCharge: z.number().min(0, 'Visit charge cannot be negative').optional(),
  hourlyRate: z.number().min(0, 'Hourly rate cannot be negative').optional(),
  minJobCharge: z.number().min(0, 'Minimum job charge cannot be negative').optional(),
  emergencySupport: z.string().min(1, 'Please select emergency support availability').optional(),
  toolsIncluded: z.string().min(1, 'Please select tools inclusion option').optional(),
  materialsProvided: z.string().min(1, 'Please select materials option').optional(),
  cancellationWindowHours: z.number().int().min(0, 'Cancellation window cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

const homeServiceCategoryOptions = [
  { value: 'plumbing', label: 'Plumbing' },
  { value: 'electrical', label: 'Electrical Repair' },
  { value: 'ac_repair', label: 'AC Repair & Servicing' },
  { value: 'carpentry', label: 'Carpentry' },
  { value: 'painting', label: 'Painting' },
  { value: 'cleaning', label: 'Home Deep Cleaning' }
];

const serviceModeOptions = [
  { value: 'on_site', label: 'On-site (Customer Location)' },
  { value: 'remote_support', label: 'Remote Guidance / Support' },
  { value: 'both', label: 'Both On-site and Remote' }
];

const serviceAreaTypeOptions = [
  { value: 'locality', label: 'Within Locality / Neighborhood' },
  { value: 'city', label: 'Entire City' },
  { value: 'multi_city', label: 'Multiple Cities' }
];

const operatingDaysOptions = [
  { value: 'weekdays', label: 'Weekdays (Mon-Fri)' },
  { value: 'all_week', label: 'All Days (Mon-Sun)' },
  { value: 'weekend_only', label: 'Weekend Only' }
];

const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const taxClassOptions = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

interface AddHomeServicesPageProps {
  editPayload?: any;
  isEditMode?: boolean;
}

const AddHomeServicesPage: React.FC<AddHomeServicesPageProps> = ({ editPayload }) => {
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
    resolver: zodResolver(homeServicesSchema),
    defaultValues: {
      homeServiceCategory: '',
      serviceMode: '',
      serviceAreaType: '',
      experienceYears: 0,
      responseTimeHours: 2,
      operatingDays: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'local_service',
        sellerSubType: 'home_services',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Home Services Payload:', payload);
      toast.success('Home service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add home service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Home Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Local Service Provider • Subcategory: Home Services
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Home Service'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message as string} />
          <FormSelect label="Home Service Category *" options={homeServiceCategoryOptions} {...register('homeServiceCategory')} error={errors.homeServiceCategory?.message as string} />
          <FormSelect label="Service Mode *" options={serviceModeOptions} {...register('serviceMode')} error={errors.serviceMode?.message as string} />
          <FormSelect label="Service Area Type *" options={serviceAreaTypeOptions} {...register('serviceAreaType')} error={errors.serviceAreaType?.message as string} />
          <FormInput label="Service Coverage *" placeholder="e.g. Ahmedabad West Zone" {...register('serviceCoverage')} error={errors.serviceCoverage?.message as string} />
          <FormInput type="number" label="Experience (Years) *" {...register('experienceYears', { valueAsNumber: true })} error={errors.experienceYears?.message as string} />
          <FormInput type="number" step="0.5" label="Response Time (Hours) *" {...register('responseTimeHours', { valueAsNumber: true })} error={errors.responseTimeHours?.message as string} />
          <FormSelect label="Operating Days *" options={operatingDaysOptions} {...register('operatingDays')} error={errors.operatingDays?.message as string} />
          <FormInput label="Operating Hours *" placeholder="e.g. 9:00 AM - 7:00 PM" {...register('operatingHours')} error={errors.operatingHours?.message as string} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe scope of work, tools used, exclusions, timeline, and customer expectations..."
        />
        {errors.description && <p className="mt-1.5 text-sm text-red-600">{errors.description.message as string}</p>}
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

export default AddHomeServicesPage;
