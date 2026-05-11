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

const repairMaintenanceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  repairCategory: z.string().min(1, 'Please select repair category'),
  itemTypeSupported: z.string().min(1, 'Please select item type supported'),
  serviceMode: z.string().min(1, 'Please select service mode'),
  serviceAreaCoverage: z.string().min(2, 'Please enter service area coverage'),
  diagnosisFee: z.number().min(0, 'Diagnosis fee cannot be negative').optional(),
  laborRatePerHour: z.number().min(0, 'Labor rate cannot be negative').optional(),
  minServiceCharge: z.number().min(0, 'Minimum service charge cannot be negative').optional(),
  sparePartsAvailable: z.string().min(1, 'Please select spare parts availability').optional(),
  pickDropAvailable: z.string().min(1, 'Please select pickup/drop availability').optional(),
  sameDayService: z.string().min(1, 'Please select same-day service availability').optional(),
  emergencySupport: z.string().min(1, 'Please select emergency support availability').optional(),
  averageTurnaroundHours: z.number().int().min(1, 'Turnaround must be at least 1 hour'),
  warrantyDays: z.number().int().min(0, 'Warranty days cannot be negative').optional(),
  technicianCount: z.number().int().min(1, 'Technician count must be at least 1'),
  operatingDays: z.string().min(1, 'Please select operating days'),
  operatingHours: z.string().min(3, 'Operating hours are required'),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

const repairCategoryOptions = [
  { value: 'home_appliance', label: 'Home Appliance Repair' },
  { value: 'electronics', label: 'Electronics Repair' },
  { value: 'it_device', label: 'IT Device Repair' },
  { value: 'furniture_fix', label: 'Furniture Fixing & Assembly' },
  { value: 'water_system', label: 'Water Purifier / Pump Repair' },
  { value: 'general_maintenance', label: 'General Maintenance' }
];

const itemTypeSupportedOptions = [
  { value: 'single_item_type', label: 'Single Item Type' },
  { value: 'multi_item_types', label: 'Multiple Item Types' },
  { value: 'all_common_household', label: 'All Common Household Items' }
];

const serviceModeOptions = [
  { value: 'at_customer_location', label: 'At Customer Location' },
  { value: 'at_service_center', label: 'At Service Center' },
  { value: 'both', label: 'Both Location and Service Center' }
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

interface AddRepairMaintenanceServicesPageProps {
  editPayload?: any;
  isEditMode?: boolean;
}

const AddRepairMaintenanceServicesPage: React.FC<AddRepairMaintenanceServicesPageProps> = ({ editPayload }) => {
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
    resolver: zodResolver(repairMaintenanceSchema),
    defaultValues: {
      repairCategory: '',
      itemTypeSupported: 'multi_item_types',
      serviceMode: '',
      averageTurnaroundHours: 24,
      technicianCount: 2,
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
        sellerSubType: 'repair_maintenance',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Repair & Maintenance Payload:', payload);
      toast.success('Repair & maintenance service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add repair & maintenance service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Repair & Maintenance Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Local Service Provider • Subcategory: Repair & Maintenance
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Repair Service'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message as string} />
          <FormSelect label="Repair Category *" options={repairCategoryOptions} {...register('repairCategory')} error={errors.repairCategory?.message as string} />
          <FormSelect label="Item Type Supported *" options={itemTypeSupportedOptions} {...register('itemTypeSupported')} error={errors.itemTypeSupported?.message as string} />
          <FormSelect label="Service Mode *" options={serviceModeOptions} {...register('serviceMode')} error={errors.serviceMode?.message as string} />
          <FormInput label="Service Area Coverage *" placeholder="e.g. Navrangpura and nearby areas" {...register('serviceAreaCoverage')} error={errors.serviceAreaCoverage?.message as string} />
          <FormInput type="number" label="Technician Count *" {...register('technicianCount', { valueAsNumber: true })} error={errors.technicianCount?.message as string} />
          <FormInput label="Operating Hours *" placeholder="e.g. 9:00 AM - 8:00 PM" {...register('operatingHours')} error={errors.operatingHours?.message as string} />
          <FormSelect label="Operating Days *" options={operatingDaysOptions} {...register('operatingDays')} error={errors.operatingDays?.message as string} />
          <FormInput type="number" label="Average Turnaround (Hours) *" {...register('averageTurnaroundHours', { valueAsNumber: true })} error={errors.averageTurnaroundHours?.message as string} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe supported repairs, included checks, spare parts policy, exclusions, and delivery timelines..."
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

export default AddRepairMaintenanceServicesPage;
