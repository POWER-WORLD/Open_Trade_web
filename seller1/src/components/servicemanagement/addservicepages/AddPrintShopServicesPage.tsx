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

interface AddPrintShopServicesPageProps {
  editPayload?: EditPayload;
}

// Zod schema
const printShopServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  printServiceType: z.string().min(1, 'Please select print service type'),
  printVolumeType: z.string().min(1, 'Please select print volume type'),
  colorSupport: z.string().min(1, 'Please select color support'),
  paperSizesSupported: z.string().min(1, 'Please select supported paper sizes'),
  turnaroundType: z.string().min(1, 'Please select turnaround type'),
  sameDayDelivery: z.string().min(1, 'Please select same-day delivery option'),
  designSupportAvailable: z.string().min(1, 'Please select design support option'),
  bindingLaminationAvailable: z.string().min(1, 'Please select binding/lamination option'),
  bulkOrderAccepted: z.string().min(1, 'Please select bulk order option'),
  operatingDays: z.string().min(1, 'Please select operating days'),
  operatingHours: z.string().min(3, 'Operating hours are required'),
  minOrderQuantity: z.number().int().min(1, 'Minimum order quantity must be at least 1'),
  blackWhiteRatePerPage: z.number().min(0, 'B/W rate cannot be negative').optional(),
  colorRatePerPage: z.number().min(0, 'Color rate cannot be negative').optional(),
  designCharge: z.number().min(0, 'Design charge cannot be negative').optional(),
  deliveryCharge: z.number().min(0, 'Delivery charge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type PrintShopFormData = z.infer<typeof printShopServiceSchema>;

// Options
const printServiceTypeOptions: SelectOption[] = [
  { value: 'document_printing', label: 'Document Printing' },
  { value: 'photo_printing', label: 'Photo Printing' },
  { value: 'marketing_materials', label: 'Marketing Materials' },
  { value: 'id_card_badge', label: 'ID Card / Badge Printing' },
  { value: 'custom_merchandise', label: 'Custom Merchandise Printing' }
];

const printVolumeTypeOptions: SelectOption[] = [
  { value: 'retail_small_orders', label: 'Retail / Small Orders' },
  { value: 'bulk_commercial_orders', label: 'Bulk / Commercial Orders' },
  { value: 'both', label: 'Both Retail and Bulk' }
];

const colorSupportOptions: SelectOption[] = [
  { value: 'bw_only', label: 'B/W Only' },
  { value: 'color_only', label: 'Color Only' },
  { value: 'bw_and_color', label: 'B/W + Color' }
];

const paperSizesOptions: SelectOption[] = [
  { value: 'a4_only', label: 'A4 Only' },
  { value: 'a3_a4', label: 'A3 + A4' },
  { value: 'multi_sizes', label: 'Multiple Sizes' }
];

const turnaroundTypeOptions: SelectOption[] = [
  { value: 'standard_24h', label: 'Standard (24 Hours)' },
  { value: 'express_6h', label: 'Express (6 Hours)' },
  { value: 'instant_walkin', label: 'Instant Walk-in' }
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
const AddPrintShopServicesPage: FC<AddPrintShopServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<PrintShopFormData>({
    resolver: zodResolver(printShopServiceSchema),
    defaultValues: {
      printServiceType: '',
      printVolumeType: 'both',
      colorSupport: 'bw_and_color',
      paperSizesSupported: 'multi_sizes',
      turnaroundType: '',
      sameDayDelivery: 'yes',
      designSupportAvailable: 'yes',
      bindingLaminationAvailable: 'yes',
      bulkOrderAccepted: 'yes',
      operatingDays: '',
      minOrderQuantity: 1,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: PrintShopFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'in_shop_service',
        sellerSubType: 'print_shop',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Print Shop Service Payload:', payload);
      toast.success('Print shop service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add print shop service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Print & Copy Shop Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: In-Shop Service Provider • Subcategory: Print & Copy Shop
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Print Shop Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Print Service Type *" options={printServiceTypeOptions} {...register('printServiceType')} error={errors.printServiceType?.message} />
          <FormSelect label="Print Volume Type *" options={printVolumeTypeOptions} {...register('printVolumeType')} error={errors.printVolumeType?.message} />
          <FormSelect label="Color Support *" options={colorSupportOptions} {...register('colorSupport')} error={errors.colorSupport?.message} />
          <FormSelect label="Paper Sizes Supported *" options={paperSizesOptions} {...register('paperSizesSupported')} error={errors.paperSizesSupported?.message} />
          <FormSelect label="Turnaround Type *" options={turnaroundTypeOptions} {...register('turnaroundType')} error={errors.turnaroundType?.message} />
          <FormSelect label="Same-day Delivery *" options={yesNoOptions} {...register('sameDayDelivery')} error={errors.sameDayDelivery?.message} />
          <FormSelect label="Design Support Available *" options={yesNoOptions} {...register('designSupportAvailable')} error={errors.designSupportAvailable?.message} />
          <FormSelect label="Binding/Lamination Available *" options={yesNoOptions} {...register('bindingLaminationAvailable')} error={errors.bindingLaminationAvailable?.message} />
          <FormSelect label="Bulk Orders Accepted *" options={yesNoOptions} {...register('bulkOrderAccepted')} error={errors.bulkOrderAccepted?.message} />
          <FormSelect label="Operating Days *" options={operatingDaysOptions} {...register('operatingDays')} error={errors.operatingDays?.message} />
          <FormInput label="Operating Hours *" placeholder="e.g. 9:00 AM - 8:00 PM" {...register('operatingHours')} error={errors.operatingHours?.message} />
          <FormInput type="number" label="Min Order Quantity *" {...register('minOrderQuantity', { valueAsNumber: true })} error={errors.minOrderQuantity?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe printing capabilities, quality standards, finishing options, timelines, and order policies..."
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

export default AddPrintShopServicesPage;
