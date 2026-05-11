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

interface AddRepairShopServicesPageProps {
  editPayload?: EditPayload;
}

// Zod schema
const repairShopServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  repairDomain: z.string().min(1, 'Please select repair domain'),
  itemCategorySupported: z.string().min(1, 'Please select item category supported'),
  serviceType: z.string().min(1, 'Please select service type'),
  diagnosisAvailable: z.string().min(1, 'Please select diagnosis availability'),
  estimatedTurnaroundHours: z.number().int().min(1, 'Turnaround must be at least 1 hour'),
  sameDayDelivery: z.string().min(1, 'Please select same-day delivery option'),
  sparePartsStocked: z.string().min(1, 'Please select spare parts availability'),
  pickupDropAvailable: z.string().min(1, 'Please select pickup/drop availability'),
  operatingDays: z.string().min(1, 'Please select operating days'),
  operatingHours: z.string().min(3, 'Operating hours are required'),
  technicianCount: z.number().int().min(1, 'Technician count must be at least 1'),
  certifiedTechnicians: z.string().min(1, 'Please select certified technician availability'),
  diagnosisFee: z.number().min(0, 'Diagnosis fee cannot be negative').optional(),
  repairCharge: z.number().min(0, 'Repair charge cannot be negative').optional(),
  expressServiceCharge: z.number().min(0, 'Express service charge cannot be negative').optional(),
  warrantyDays: z.number().int().min(0, 'Warranty days cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type RepairShopFormData = z.infer<typeof repairShopServiceSchema>;

// Options
const repairDomainOptions: SelectOption[] = [
  { value: 'mobile_repair', label: 'Mobile Repair' },
  { value: 'laptop_desktop_repair', label: 'Laptop/Desktop Repair' },
  { value: 'home_appliance_repair', label: 'Home Appliance Repair' },
  { value: 'watch_accessory_repair', label: 'Watch/Accessory Repair' },
  { value: 'electronic_gadget_repair', label: 'Electronic Gadget Repair' }
];

const itemCategorySupportedOptions: SelectOption[] = [
  { value: 'single_category', label: 'Single Category' },
  { value: 'multiple_categories', label: 'Multiple Categories' },
  { value: 'all_common_items', label: 'All Common Repair Items' }
];

const serviceTypeOptions: SelectOption[] = [
  { value: 'in_shop_only', label: 'In-shop Repair Only' },
  { value: 'in_shop_and_on_site', label: 'In-shop + On-site' },
  { value: 'in_shop_with_pickup', label: 'In-shop + Pickup/Drop' }
];

const yesNoOptions: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const operatingDaysOptions: SelectOption[] = [
  { value: 'weekdays', label: 'Weekdays (Mon-Fri)' },
  { value: 'all_week', label: 'All Days (Mon-Sun)' },
  { value: 'weekend_only', label: 'Weekend Only' }
];

const taxClassOptions: SelectOption[] = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

// Component
const AddRepairShopServicesPage: FC<AddRepairShopServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<RepairShopFormData>({
    resolver: zodResolver(repairShopServiceSchema),
    defaultValues: {
      repairDomain: '',
      itemCategorySupported: 'multiple_categories',
      serviceType: '',
      diagnosisAvailable: 'yes',
      estimatedTurnaroundHours: 24,
      sameDayDelivery: 'no',
      sparePartsStocked: 'yes',
      pickupDropAvailable: 'no',
      operatingDays: '',
      technicianCount: 2,
      certifiedTechnicians: 'yes',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: RepairShopFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'in_shop_service',
        sellerSubType: 'repair_shop',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Repair Shop Service Payload:', payload);
      toast.success('Repair shop service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add repair shop service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Repair Shop Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: In-Shop Service Provider • Subcategory: Repair Shop
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Repair Shop Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Repair Domain *" options={repairDomainOptions} {...register('repairDomain')} error={errors.repairDomain?.message} />
          <FormSelect label="Item Category Supported *" options={itemCategorySupportedOptions} {...register('itemCategorySupported')} error={errors.itemCategorySupported?.message} />
          <FormSelect label="Service Type *" options={serviceTypeOptions} {...register('serviceType')} error={errors.serviceType?.message} />
          <FormSelect label="Diagnosis Available *" options={yesNoOptions} {...register('diagnosisAvailable')} error={errors.diagnosisAvailable?.message} />
          <FormInput type="number" label="Estimated Turnaround (Hours) *" {...register('estimatedTurnaroundHours', { valueAsNumber: true })} error={errors.estimatedTurnaroundHours?.message} />
          <FormSelect label="Same-day Delivery *" options={yesNoOptions} {...register('sameDayDelivery')} error={errors.sameDayDelivery?.message} />
          <FormSelect label="Spare Parts Stocked *" options={yesNoOptions} {...register('sparePartsStocked')} error={errors.sparePartsStocked?.message} />
          <FormSelect label="Pickup & Drop Available *" options={yesNoOptions} {...register('pickupDropAvailable')} error={errors.pickupDropAvailable?.message} />
          <FormSelect label="Operating Days *" options={operatingDaysOptions} {...register('operatingDays')} error={errors.operatingDays?.message} />
          <FormInput label="Operating Hours *" placeholder="e.g. 10:00 AM - 8:00 PM" {...register('operatingHours')} error={errors.operatingHours?.message} />
          <FormInput type="number" label="Technician Count *" {...register('technicianCount', { valueAsNumber: true })} error={errors.technicianCount?.message} />
          <FormSelect label="Certified Technicians *" options={yesNoOptions} {...register('certifiedTechnicians')} error={errors.certifiedTechnicians?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe supported repairs, diagnostics process, turnaround timelines, warranty terms, and exclusions..."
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

export default AddRepairShopServicesPage;
