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

const salonSpaServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  serviceCategory: z.string().min(1, 'Please select service category'),
  targetAudience: z.string().min(1, 'Please select target audience'),
  salonType: z.string().min(1, 'Please select salon/spa type'),
  appointmentRequired: z.string().min(1, 'Please select appointment requirement'),
  walkInAllowed: z.string().min(1, 'Please select walk-in availability'),
  averageSessionMinutes: z.number().int().min(15, 'Average session should be at least 15 minutes'),
  staffCount: z.number().int().min(1, 'Staff count must be at least 1'),
  certifiedStaff: z.string().min(1, 'Please select certified staff option'),
  hygieneProtocolLevel: z.string().min(1, 'Please select hygiene protocol level'),
  operatingDays: z.string().min(1, 'Please select operating days'),
  operatingHours: z.string().min(3, 'Operating hours are required'),
  inShopServiceOnly: z.string().min(1, 'Please select in-shop service mode'),
  basePrice: z.number().min(0, 'Base price cannot be negative').optional(),
  packagePrice: z.number().min(0, 'Package price cannot be negative').optional(),
  premiumSlotCharge: z.number().min(0, 'Premium slot charge cannot be negative').optional(),
  cancellationWindowHours: z.number().int().min(0, 'Cancellation window cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

const serviceCategoryOptions = [
  { value: 'hair_services', label: 'Hair Services' },
  { value: 'skin_care', label: 'Skin Care' },
  { value: 'spa_therapy', label: 'Spa Therapy' },
  { value: 'makeup', label: 'Makeup Services' },
  { value: 'nail_art', label: 'Nail Services' },
  { value: 'bridal_packages', label: 'Bridal Packages' }
];

const targetAudienceOptions = [
  { value: 'women', label: 'Women' },
  { value: 'men', label: 'Men' },
  { value: 'unisex', label: 'Unisex' }
];

const salonTypeOptions = [
  { value: 'salon', label: 'Salon' },
  { value: 'spa', label: 'Spa' },
  { value: 'salon_and_spa', label: 'Salon + Spa' },
  { value: 'premium_studio', label: 'Premium Studio' }
];

const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const hygieneProtocolOptions = [
  { value: 'basic', label: 'Basic' },
  { value: 'standard', label: 'Standard' },
  { value: 'advanced', label: 'Advanced' }
];

const operatingDaysOptions = [
  { value: 'weekdays', label: 'Weekdays (Mon-Fri)' },
  { value: 'all_week', label: 'All Days (Mon-Sun)' },
  { value: 'weekend_only', label: 'Weekend Only' }
];

const taxClassOptions = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

interface AddSalonSpaServicesPageProps {
  editPayload?: any;
  isEditMode?: boolean;
}

const AddSalonSpaServicesPage: React.FC<AddSalonSpaServicesPageProps> = ({ editPayload }) => {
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
    resolver: zodResolver(salonSpaServiceSchema),
    defaultValues: {
      serviceCategory: '',
      targetAudience: 'unisex',
      salonType: '',
      appointmentRequired: 'yes',
      walkInAllowed: 'yes',
      averageSessionMinutes: 60,
      staffCount: 3,
      certifiedStaff: 'yes',
      hygieneProtocolLevel: 'standard',
      operatingDays: '',
      inShopServiceOnly: 'yes',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);
    try {
      const payload = {
        sellerType: 'in_shop_service',
        sellerSubType: 'salon_spa',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Salon & Spa Payload:', payload);
      toast.success('Salon & spa service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add salon & spa service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Salon & Spa Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: In-Shop Service Provider • Subcategory: Salon & Spa
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Salon & Spa Service'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message as string} />
          <FormSelect label="Service Category *" options={serviceCategoryOptions} {...register('serviceCategory')} error={errors.serviceCategory?.message as string} />
          <FormSelect label="Target Audience *" options={targetAudienceOptions} {...register('targetAudience')} error={errors.targetAudience?.message as string} />
          <FormSelect label="Salon / Spa Type *" options={salonTypeOptions} {...register('salonType')} error={errors.salonType?.message as string} />
          <FormSelect label="Appointment Required *" options={yesNoOptions} {...register('appointmentRequired')} error={errors.appointmentRequired?.message as string} />
          <FormSelect label="Walk-in Allowed *" options={yesNoOptions} {...register('walkInAllowed')} error={errors.walkInAllowed?.message as string} />
          <FormInput type="number" label="Average Session (Minutes) *" {...register('averageSessionMinutes', { valueAsNumber: true })} error={errors.averageSessionMinutes?.message as string} />
          <FormInput type="number" label="Staff Count *" {...register('staffCount', { valueAsNumber: true })} error={errors.staffCount?.message as string} />
          <FormSelect label="Certified Staff *" options={yesNoOptions} {...register('certifiedStaff')} error={errors.certifiedStaff?.message as string} />
          <FormSelect label="Hygiene Protocol *" options={hygieneProtocolOptions} {...register('hygieneProtocolLevel')} error={errors.hygieneProtocolLevel?.message as string} />
          <FormSelect label="Operating Days *" options={operatingDaysOptions} {...register('operatingDays')} error={errors.operatingDays?.message as string} />
          <FormInput label="Operating Hours *" placeholder="e.g. 10:00 AM - 9:00 PM" {...register('operatingHours')} error={errors.operatingHours?.message as string} />
          <FormSelect label="In-Shop Service Only *" options={yesNoOptions} {...register('inShopServiceOnly')} error={errors.inShopServiceOnly?.message as string} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe procedures, products used, package inclusions, exclusions, and care guidelines..."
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

export default AddSalonSpaServicesPage;
