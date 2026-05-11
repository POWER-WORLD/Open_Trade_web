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

interface AddEventManagementAgencyServicesPageProps {
  editPayload?: EditPayload;
}

const eventManagementAgencyServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  agencyModel: z.string().min(1, 'Please select agency model'),
  primaryEventType: z.string().min(1, 'Please select primary event type'),
  secondaryEventType: z.string().min(1, 'Please select secondary event type'),
  eventRegion: z.string().min(1, 'Please select event region'),
  targetClientType: z.string().min(1, 'Please select target client type'),
  eventTeamSize: z.number().int().min(1, 'Event team size must be at least 1'),
  yearsInOperation: z.number().int().min(0, 'Years in operation cannot be negative'),
  venueSourcingIncluded: z.string().min(1, 'Please select venue sourcing option'),
  vendorManagementIncluded: z.string().min(1, 'Please select vendor management option'),
  decorProductionIncluded: z.string().min(1, 'Please select decor & production option'),
  guestManagementIncluded: z.string().min(1, 'Please select guest management option'),
  logisticsIncluded: z.string().min(1, 'Please select logistics option'),
  onSiteCoordinationIncluded: z.string().min(1, 'Please select on-site coordination option'),
  postEventReportingIncluded: z.string().min(1, 'Please select post-event reporting option'),
  averagePlanningLeadDays: z.number().int().min(1, 'Planning lead days must be at least 1'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  monthlyRetainerFee: z.number().min(0, 'Monthly retainer fee cannot be negative').optional(),
  eventBaseFee: z.number().min(0, 'Event base fee cannot be negative').optional(),
  perGuestHandlingFee: z.number().min(0, 'Per guest handling fee cannot be negative').optional(),
  rushEventSurcharge: z.number().min(0, 'Rush event surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type EventManagementFormData = z.infer<typeof eventManagementAgencyServiceSchema>;

const agencyModelOptions: SelectOption[] = [
  { value: 'full_service_events', label: 'Full-Service Event Agency' },
  { value: 'corporate_events_specialist', label: 'Corporate Events Specialist' },
  { value: 'social_events_specialist', label: 'Social Events Specialist' },
  { value: 'wedding_events_agency', label: 'Wedding Events Agency' },
  { value: 'hybrid_virtual_events', label: 'Hybrid / Virtual Events Agency' }
];

const eventTypeOptions: SelectOption[] = [
  { value: 'corporate_conferences', label: 'Corporate Conferences' },
  { value: 'brand_launches', label: 'Brand Launches' },
  { value: 'weddings_social_events', label: 'Weddings & Social Events' },
  { value: 'exhibitions_trade_shows', label: 'Exhibitions & Trade Shows' },
  { value: 'virtual_webinars', label: 'Virtual Events & Webinars' },
  { value: 'mixed_events', label: 'Mixed Event Portfolio' }
];

const eventRegionOptions: SelectOption[] = [
  { value: 'local', label: 'Local' },
  { value: 'national', label: 'National' },
  { value: 'international', label: 'International' }
];

const targetClientTypeOptions: SelectOption[] = [
  { value: 'individual', label: 'Individual' },
  { value: 'startup', label: 'Startup' },
  { value: 'smb', label: 'SMB' },
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'mixed', label: 'Mixed Client Portfolio' }
];

const yesNoOptions: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const communicationChannelOptions: SelectOption[] = [
  { value: 'email', label: 'Email' },
  { value: 'chat', label: 'Chat' },
  { value: 'video_call', label: 'Video Call' },
  { value: 'mixed', label: 'Mixed Channels' }
];

const taxClassOptions: SelectOption[] = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

const AddEventManagementAgencyServicesPage: FC<AddEventManagementAgencyServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<EventManagementFormData>({
    resolver: zodResolver(eventManagementAgencyServiceSchema),
    defaultValues: {
      agencyModel: '',
      primaryEventType: '',
      secondaryEventType: '',
      eventRegion: 'national',
      targetClientType: 'smb',
      eventTeamSize: 6,
      yearsInOperation: 0,
      venueSourcingIncluded: 'yes',
      vendorManagementIncluded: 'yes',
      decorProductionIncluded: 'yes',
      guestManagementIncluded: 'yes',
      logisticsIncluded: 'yes',
      onSiteCoordinationIncluded: 'yes',
      postEventReportingIncluded: 'yes',
      averagePlanningLeadDays: 30,
      responseSlaHours: 8,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: EventManagementFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'agency',
        sellerSubType: 'event_management',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Event Management Agency Service Payload:', payload);
      toast.success('Event management agency service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add event management agency service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Event Management Agency Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Agency • Subcategory: Event Management
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Event Management Agency Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Agency Model *" options={agencyModelOptions} {...register('agencyModel')} error={errors.agencyModel?.message} />
          <FormSelect label="Primary Event Type *" options={eventTypeOptions} {...register('primaryEventType')} error={errors.primaryEventType?.message} />
          <FormSelect label="Secondary Event Type *" options={eventTypeOptions} {...register('secondaryEventType')} error={errors.secondaryEventType?.message} />
          <FormSelect label="Event Region *" options={eventRegionOptions} {...register('eventRegion')} error={errors.eventRegion?.message} />
          <FormSelect label="Target Client Type *" options={targetClientTypeOptions} {...register('targetClientType')} error={errors.targetClientType?.message} />
          <FormInput type="number" label="Event Team Size *" {...register('eventTeamSize', { valueAsNumber: true })} error={errors.eventTeamSize?.message} />
          <FormInput type="number" label="Years in Operation *" {...register('yearsInOperation', { valueAsNumber: true })} error={errors.yearsInOperation?.message} />
          <FormSelect label="Venue Sourcing Included *" options={yesNoOptions} {...register('venueSourcingIncluded')} error={errors.venueSourcingIncluded?.message} />
          <FormSelect label="Vendor Management Included *" options={yesNoOptions} {...register('vendorManagementIncluded')} error={errors.vendorManagementIncluded?.message} />
          <FormSelect label="Decor & Production Included *" options={yesNoOptions} {...register('decorProductionIncluded')} error={errors.decorProductionIncluded?.message} />
          <FormSelect label="Guest Management Included *" options={yesNoOptions} {...register('guestManagementIncluded')} error={errors.guestManagementIncluded?.message} />
          <FormSelect label="Logistics Included *" options={yesNoOptions} {...register('logisticsIncluded')} error={errors.logisticsIncluded?.message} />
          <FormSelect label="On-site Coordination Included *" options={yesNoOptions} {...register('onSiteCoordinationIncluded')} error={errors.onSiteCoordinationIncluded?.message} />
          <FormSelect label="Post-event Reporting Included *" options={yesNoOptions} {...register('postEventReportingIncluded')} error={errors.postEventReportingIncluded?.message} />
          <FormInput type="number" label="Average Planning Lead (Days) *" {...register('averagePlanningLeadDays', { valueAsNumber: true })} error={errors.averagePlanningLeadDays?.message} />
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
          placeholder="Describe event planning process, vendor network, event features, and post-event support..."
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

export default AddEventManagementAgencyServicesPage;
