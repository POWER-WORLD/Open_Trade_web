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

interface AddRestaurantServicesPageProps {
  editPayload?: EditPayload;
}

// Zod schema
const restaurantServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  cuisineType: z.string().min(1, 'Please select cuisine type'),
  restaurantFormat: z.string().min(1, 'Please select restaurant format'),
  serviceModel: z.string().min(1, 'Please select service model'),
  seatingCapacity: z.number().int().min(1, 'Seating capacity must be at least 1'),
  avgPreparationMinutes: z.number().int().min(5, 'Preparation time must be at least 5 minutes'),
  openingHours: z.string().min(3, 'Opening hours are required'),
  operatingDays: z.string().min(1, 'Please select operating days'),
  deliveryAvailable: z.string().min(1, 'Please select delivery availability').optional(),
  takeawayAvailable: z.string().min(1, 'Please select takeaway availability').optional(),
  dineInAvailable: z.string().min(1, 'Please select dine-in availability').optional(),
  vegNonVegType: z.string().min(1, 'Please select food type'),
  fssaiLicenseNumber: z.string().min(6, 'FSSAI license number is required'),
  staffCount: z.number().int().min(1, 'Staff count must be at least 1'),
  averageOrderValue: z.number().min(0, 'Average order value cannot be negative').optional(),
  minimumOrderForDelivery: z.number().min(0, 'Minimum order cannot be negative').optional(),
  packagingCharge: z.number().min(0, 'Packaging charge cannot be negative').optional(),
  cancellationWindowMinutes: z.number().int().min(0, 'Cancellation window cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type RestaurantFormData = z.infer<typeof restaurantServiceSchema>;

// Options
const cuisineTypeOptions: SelectOption[] = [
  { value: 'north_indian', label: 'North Indian' },
  { value: 'south_indian', label: 'South Indian' },
  { value: 'chinese', label: 'Chinese' },
  { value: 'continental', label: 'Continental' },
  { value: 'fast_food', label: 'Fast Food' },
  { value: 'multi_cuisine', label: 'Multi Cuisine' }
];

const restaurantFormatOptions: SelectOption[] = [
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'cafe', label: 'Cafe' },
  { value: 'cloud_kitchen', label: 'Cloud Kitchen' },
  { value: 'food_court_outlet', label: 'Food Court Outlet' }
];

const serviceModelOptions: SelectOption[] = [
  { value: 'dine_in_only', label: 'Dine-in Only' },
  { value: 'delivery_takeaway', label: 'Delivery + Takeaway' },
  { value: 'all_channels', label: 'Dine-in + Delivery + Takeaway' }
];

const yesNoOptions: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const vegNonVegOptions: SelectOption[] = [
  { value: 'veg_only', label: 'Veg Only' },
  { value: 'non_veg_only', label: 'Non-Veg Only' },
  { value: 'both', label: 'Veg + Non-Veg' }
];

const operatingDaysOptions: SelectOption[] = [
  { value: 'weekdays', label: 'Weekdays (Mon-Fri)' },
  { value: 'all_week', label: 'All Days (Mon-Sun)' },
  { value: 'weekend_only', label: 'Weekend Only' }
];

const taxClassOptions: SelectOption[] = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' }
];

// Component
const AddRestaurantServicesPage: FC<AddRestaurantServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<RestaurantFormData>({
    resolver: zodResolver(restaurantServiceSchema),
    defaultValues: {
      cuisineType: '',
      restaurantFormat: '',
      serviceModel: '',
      seatingCapacity: 20,
      avgPreparationMinutes: 25,
      operatingDays: '',
      vegNonVegType: 'both',
      staffCount: 5,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: RestaurantFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'in_shop_service',
        sellerSubType: 'restaurant',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Restaurant Service Payload:', payload);
      toast.success('Restaurant service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add restaurant service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Restaurant & Cafe Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: In-Shop Service Provider • Subcategory: Restaurant & Cafe
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Restaurant Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Business Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Cuisine Type *" options={cuisineTypeOptions} {...register('cuisineType')} error={errors.cuisineType?.message} />
          <FormSelect label="Restaurant Format *" options={restaurantFormatOptions} {...register('restaurantFormat')} error={errors.restaurantFormat?.message} />
          <FormSelect label="Service Model *" options={serviceModelOptions} {...register('serviceModel')} error={errors.serviceModel?.message} />
          <FormInput type="number" label="Seating Capacity *" {...register('seatingCapacity', { valueAsNumber: true })} error={errors.seatingCapacity?.message} />
          <FormInput type="number" label="Average Preparation (Minutes) *" {...register('avgPreparationMinutes', { valueAsNumber: true })} error={errors.avgPreparationMinutes?.message} />
          <FormInput label="Opening Hours *" placeholder="e.g. 10:00 AM - 11:00 PM" {...register('openingHours')} error={errors.openingHours?.message} />
          <FormSelect label="Operating Days *" options={operatingDaysOptions} {...register('operatingDays')} error={errors.operatingDays?.message} />
          <FormSelect label="Food Type *" options={vegNonVegOptions} {...register('vegNonVegType')} error={errors.vegNonVegType?.message} />
          <FormInput label="FSSAI License Number *" {...register('fssaiLicenseNumber')} error={errors.fssaiLicenseNumber?.message} />
          <FormInput type="number" label="Staff Count *" {...register('staffCount', { valueAsNumber: true })} error={errors.staffCount?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe menu highlights, service standards, seating experience, delivery coverage, and special policies..."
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

export default AddRestaurantServicesPage;
