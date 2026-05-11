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

const automotiveServicesSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  automotiveServiceCategory: z.string().min(1, 'Please select automotive service category'),
  vehicleTypeSupported: z.string().min(1, 'Please select supported vehicle type'),
  serviceMode: z.string().min(1, 'Please select service mode'),
  workshopType: z.string().min(1, 'Please select workshop type'),
  roadsideAssistance: z.string().min(1, 'Please select roadside assistance option'),
  responseTimeMinutes: z.number().int().min(10, 'Response time should be at least 10 minutes'),
  serviceAreaCoverage: z.string().min(2, 'Please enter service area coverage'),
  operatingDays: z.string().min(1, 'Please select operating days'),
  operatingHours: z.string().min(3, 'Operating hours are required'),
  technicianCount: z.number().int().min(1, 'Technician count must be at least 1'),
  certifiedTechnicians: z.string().min(1, 'Please select certification availability'),
  inspectionFee: z.number().min(0, 'Inspection fee cannot be negative').optional(),
  laborRatePerHour: z.number().min(0, 'Labor rate cannot be negative').optional(),
  pickupDropAvailable: z.string().min(1, 'Please select pickup/drop availability').optional(),
  emergencyServiceCharge: z.number().min(0, 'Emergency service charge cannot be negative').optional(),
  warrantyDays: z.number().int().min(0, 'Warranty days cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

const automotiveServiceCategoryOptions = [
  { value: 'periodic_maintenance', label: 'Periodic Maintenance' },
  { value: 'engine_repair', label: 'Engine Repair & Diagnostics' },
  { value: 'battery_service', label: 'Battery Service / Replacement' },
  { value: 'tire_wheel_service', label: 'Tyre & Wheel Service' },
  { value: 'car_wash_detailing', label: 'Car Wash & Detailing' },
  { value: 'breakdown_assistance', label: 'Breakdown Assistance' }
];

const vehicleTypeSupportedOptions = [
  { value: 'two_wheeler', label: 'Two Wheeler' },
  { value: 'four_wheeler', label: 'Four Wheeler' },
  { value: 'commercial_vehicle', label: 'Commercial Vehicle' },
  { value: 'all_vehicle_types', label: 'All Vehicle Types' }
];

const serviceModeOptions = [
  { value: 'at_workshop', label: 'At Workshop' },
  { value: 'doorstep', label: 'Doorstep Service' },
  { value: 'both', label: 'Both Workshop and Doorstep' }
];

const workshopTypeOptions = [
  { value: 'authorized', label: 'Authorized Service Center' },
  { value: 'multi_brand_garage', label: 'Multi-brand Garage' },
  { value: 'specialized', label: 'Specialized Workshop' },
  { value: 'mobile_unit', label: 'Mobile Service Unit' }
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

const taxClassOptions = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

interface AddAutomotiveServicesPageProps {
  editPayload?: any;
  isEditMode?: boolean;
}

const AddAutomotiveServicesPage: React.FC<AddAutomotiveServicesPageProps> = ({ editPayload }) => {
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
    resolver: zodResolver(automotiveServicesSchema),
    defaultValues: {
      automotiveServiceCategory: '',
      vehicleTypeSupported: 'all_vehicle_types',
      serviceMode: '',
      workshopType: '',
      roadsideAssistance: 'no',
      responseTimeMinutes: 45,
      operatingDays: '',
      technicianCount: 2,
      certifiedTechnicians: 'yes',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'local_service',
        sellerSubType: 'automotive',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Automotive Services Payload:', payload);
      toast.success('Automotive service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add automotive service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Automotive Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Local Service Provider • Subcategory: Automotive Services
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Automotive Service'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message as string} />
          <FormSelect label="Automotive Service Category *" options={automotiveServiceCategoryOptions} {...register('automotiveServiceCategory')} error={errors.automotiveServiceCategory?.message as string} />
          <FormSelect label="Vehicle Type Supported *" options={vehicleTypeSupportedOptions} {...register('vehicleTypeSupported')} error={errors.vehicleTypeSupported?.message as string} />
          <FormSelect label="Service Mode *" options={serviceModeOptions} {...register('serviceMode')} error={errors.serviceMode?.message as string} />
          <FormSelect label="Workshop Type *" options={workshopTypeOptions} {...register('workshopType')} error={errors.workshopType?.message as string} />
          <FormSelect label="Roadside Assistance *" options={yesNoOptions} {...register('roadsideAssistance')} error={errors.roadsideAssistance?.message as string} />
          <FormInput type="number" label="Average Response Time (Minutes) *" {...register('responseTimeMinutes', { valueAsNumber: true })} error={errors.responseTimeMinutes?.message as string} />
          <FormInput label="Service Area Coverage *" placeholder="e.g. SG Highway, Satellite, Prahladnagar" {...register('serviceAreaCoverage')} error={errors.serviceAreaCoverage?.message as string} />
          <FormSelect label="Operating Days *" options={operatingDaysOptions} {...register('operatingDays')} error={errors.operatingDays?.message as string} />
          <FormInput label="Operating Hours *" placeholder="e.g. 8:00 AM - 9:00 PM" {...register('operatingHours')} error={errors.operatingHours?.message as string} />
          <FormInput type="number" label="Technician Count *" {...register('technicianCount', { valueAsNumber: true })} error={errors.technicianCount?.message as string} />
          <FormSelect label="Certified Technicians *" options={yesNoOptions} {...register('certifiedTechnicians')} error={errors.certifiedTechnicians?.message as string} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe diagnostics process, tools/equipment used, included checks, exclusions, and turnaround expectations..."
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

export default AddAutomotiveServicesPage;
