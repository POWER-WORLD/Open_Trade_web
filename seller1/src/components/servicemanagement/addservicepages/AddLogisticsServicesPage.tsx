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

interface AddLogisticsServicesPageProps {
  editPayload?: EditPayload;
}

// Zod schema
const logisticsServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  logisticsModel: z.string().min(1, 'Please select logistics model'),
  primaryLogisticsFocus: z.string().min(1, 'Please select primary logistics focus'),
  secondaryLogisticsFocus: z.string().min(1, 'Please select secondary logistics focus'),
  transportMode: z.string().min(1, 'Please select transport mode'),
  serviceRegion: z.string().min(1, 'Please select service region'),
  targetClientType: z.string().min(1, 'Please select target client type'),
  operationsTeamSize: z.number().int().min(1, 'Operations team size must be at least 1'),
  yearsInOperation: z.number().int().min(0, 'Years in operation cannot be negative'),
  warehousingIncluded: z.string().min(1, 'Please select warehousing option'),
  inventoryManagementIncluded: z.string().min(1, 'Please select inventory management option'),
  lastMileDeliveryIncluded: z.string().min(1, 'Please select last-mile delivery option'),
  reverseLogisticsIncluded: z.string().min(1, 'Please select reverse logistics option'),
  routeOptimizationIncluded: z.string().min(1, 'Please select route optimization option'),
  customsDocumentationIncluded: z.string().min(1, 'Please select customs documentation option'),
  trackingPortalIncluded: z.string().min(1, 'Please select tracking portal option'),
  averageFulfillmentDays: z.number().int().min(1, 'Fulfillment timeline must be at least 1 day'),
  onTimeDeliverySlaPercentage: z.number().min(80, 'On-time delivery SLA should be at least 80%').max(100, 'On-time delivery SLA cannot exceed 100%'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  monthlyServiceFee: z.number().min(0, 'Monthly service fee cannot be negative').optional(),
  onboardingSetupFee: z.number().min(0, 'Onboarding setup fee cannot be negative').optional(),
  perShipmentHandlingFee: z.number().min(0, 'Per shipment handling fee cannot be negative').optional(),
  urgentDispatchSurcharge: z.number().min(0, 'Urgent dispatch surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type LogisticsFormData = z.infer<typeof logisticsServiceSchema>;

// Options
const logisticsModelOptions: SelectOption[] = [
  { value: '3pl_provider', label: '3PL Provider' },
  { value: '4pl_orchestrator', label: '4PL Orchestrator' },
  { value: 'distribution_partner', label: 'Distribution Partner' },
  { value: 'fulfillment_partner', label: 'Fulfillment Partner' },
  { value: 'hybrid_model', label: 'Hybrid Model' }
];

const logisticsFocusOptions: SelectOption[] = [
  { value: 'warehousing_fulfillment', label: 'Warehousing & Fulfillment' },
  { value: 'transport_distribution', label: 'Transport & Distribution' },
  { value: 'last_mile_delivery', label: 'Last-Mile Delivery' },
  { value: 'cross_border_logistics', label: 'Cross-Border Logistics' },
  { value: 'cold_chain_logistics', label: 'Cold Chain Logistics' },
  { value: 'mixed_logistics_services', label: 'Mixed Logistics Services' }
];

const transportModeOptions: SelectOption[] = [
  { value: 'road', label: 'Road' },
  { value: 'rail', label: 'Rail' },
  { value: 'air', label: 'Air' },
  { value: 'sea', label: 'Sea' },
  { value: 'multimodal', label: 'Multimodal' }
];

const serviceRegionOptions: SelectOption[] = [
  { value: 'local', label: 'Local' },
  { value: 'national', label: 'National' },
  { value: 'international', label: 'International' }
];

const targetClientTypeOptions: SelectOption[] = [
  { value: 'smb', label: 'SMB' },
  { value: 'mid_market', label: 'Mid-Market' },
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'ecommerce_brand', label: 'E-commerce Brand' },
  { value: 'mixed', label: 'Mixed Client Portfolio' }
];

const yesNoOptions: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const communicationChannelOptions: SelectOption[] = [
  { value: 'email', label: 'Email' },
  { value: 'chat', label: 'Chat' },
  { value: 'ticketing_portal', label: 'Ticketing Portal' },
  { value: 'mixed', label: 'Mixed Channels' }
];

const taxClassOptions: SelectOption[] = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

// Component
const AddLogisticsServicesPage: FC<AddLogisticsServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<LogisticsFormData>({
    resolver: zodResolver(logisticsServiceSchema),
    defaultValues: {
      logisticsModel: '',
      primaryLogisticsFocus: '',
      secondaryLogisticsFocus: '',
      transportMode: 'multimodal',
      serviceRegion: 'national',
      targetClientType: 'enterprise',
      operationsTeamSize: 12,
      yearsInOperation: 0,
      warehousingIncluded: 'yes',
      inventoryManagementIncluded: 'yes',
      lastMileDeliveryIncluded: 'yes',
      reverseLogisticsIncluded: 'yes',
      routeOptimizationIncluded: 'yes',
      customsDocumentationIncluded: 'no',
      trackingPortalIncluded: 'yes',
      averageFulfillmentDays: 2,
      onTimeDeliverySlaPercentage: 98,
      responseSlaHours: 4,
      communicationChannel: 'ticketing_portal',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: LogisticsFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'enterprise_service',
        sellerSubType: 'logistics_services',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Logistics Service Payload:', payload);
      toast.success('Logistics service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add logistics service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Logistics Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Enterprise Service Provider • Subcategory: Logistics Services
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Logistics Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Logistics Model *" options={logisticsModelOptions} {...register('logisticsModel')} error={errors.logisticsModel?.message} />
          <FormSelect label="Primary Logistics Focus *" options={logisticsFocusOptions} {...register('primaryLogisticsFocus')} error={errors.primaryLogisticsFocus?.message} />
          <FormSelect label="Secondary Logistics Focus *" options={logisticsFocusOptions} {...register('secondaryLogisticsFocus')} error={errors.secondaryLogisticsFocus?.message} />
          <FormSelect label="Transport Mode *" options={transportModeOptions} {...register('transportMode')} error={errors.transportMode?.message} />
          <FormSelect label="Service Region *" options={serviceRegionOptions} {...register('serviceRegion')} error={errors.serviceRegion?.message} />
          <FormSelect label="Target Client Type *" options={targetClientTypeOptions} {...register('targetClientType')} error={errors.targetClientType?.message} />
          <FormInput type="number" label="Operations Team Size *" {...register('operationsTeamSize', { valueAsNumber: true })} error={errors.operationsTeamSize?.message} />
          <FormInput type="number" label="Years in Operation *" {...register('yearsInOperation', { valueAsNumber: true })} error={errors.yearsInOperation?.message} />
          <FormSelect label="Warehousing Included *" options={yesNoOptions} {...register('warehousingIncluded')} error={errors.warehousingIncluded?.message} />
          <FormSelect label="Inventory Management Included *" options={yesNoOptions} {...register('inventoryManagementIncluded')} error={errors.inventoryManagementIncluded?.message} />
          <FormSelect label="Last-Mile Delivery Included *" options={yesNoOptions} {...register('lastMileDeliveryIncluded')} error={errors.lastMileDeliveryIncluded?.message} />
          <FormSelect label="Reverse Logistics Included *" options={yesNoOptions} {...register('reverseLogisticsIncluded')} error={errors.reverseLogisticsIncluded?.message} />
          <FormSelect label="Route Optimization Included *" options={yesNoOptions} {...register('routeOptimizationIncluded')} error={errors.routeOptimizationIncluded?.message} />
          <FormSelect label="Customs Documentation Included *" options={yesNoOptions} {...register('customsDocumentationIncluded')} error={errors.customsDocumentationIncluded?.message} />
          <FormSelect label="Tracking Portal Included *" options={yesNoOptions} {...register('trackingPortalIncluded')} error={errors.trackingPortalIncluded?.message} />
          <FormInput type="number" label="Average Fulfillment (Days) *" {...register('averageFulfillmentDays', { valueAsNumber: true })} error={errors.averageFulfillmentDays?.message} />
          <FormInput type="number" label="On-Time Delivery SLA (%) *" {...register('onTimeDeliverySlaPercentage', { valueAsNumber: true })} error={errors.onTimeDeliverySlaPercentage?.message} />
          <FormInput type="number" step="1" label="Response SLA (Hours) *" {...register('responseSlaHours', { valueAsNumber: true })} error={errors.responseSlaHours?.message} />
          <FormSelect label="Communication Channel *" options={communicationChannelOptions} {...register('communicationChannel')} error={errors.communicationChannel?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe logistics capabilities, fulfillment process, tracking systems, SLAs, and service coverage..."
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

export default AddLogisticsServicesPage;
