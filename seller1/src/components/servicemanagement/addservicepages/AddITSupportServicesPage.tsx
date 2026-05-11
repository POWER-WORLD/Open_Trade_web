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

interface AddITSupportServicesPageProps {
  editPayload?: EditPayload;
}

const itSupportServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  supportCategory: z.string().min(1, 'Please select support category'),
  supportModel: z.string().min(1, 'Please select support model'),
  clientType: z.string().min(1, 'Please select client type'),
  platformCoverage: z.string().min(1, 'Please select platform coverage'),
  remoteSupportOnly: z.string().min(1, 'Please select remote support option'),
  supportHoursModel: z.string().min(1, 'Please select support hours model'),
  firstResponseSlaMinutes: z.number().int().min(5, 'First response SLA must be at least 5 minutes'),
  resolutionSlaHours: z.number().int().min(1, 'Resolution SLA must be at least 1 hour'),
  ticketingSystemUsed: z.string().min(2, 'Please specify ticketing system'),
  monitoringIncluded: z.string().min(1, 'Please select monitoring option'),
  backupManagementIncluded: z.string().min(1, 'Please select backup management option'),
  securitySupportIncluded: z.string().min(1, 'Please select security support option'),
  onsiteVisitAvailable: z.string().min(1, 'Please select onsite visit availability'),
  escalationSupportLevel: z.string().min(1, 'Please select escalation support level'),
  monthlyTicketLimit: z.number().int().min(1, 'Monthly ticket limit must be at least 1'),
  setupFee: z.number().min(0, 'Setup fee cannot be negative').optional(),
  monthlySupportFee: z.number().min(0, 'Monthly support fee cannot be negative').optional(),
  additionalTicketFee: z.number().min(0, 'Additional ticket fee cannot be negative').optional(),
  emergencySupportSurcharge: z.number().min(0, 'Emergency support surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type ITSupportFormData = z.infer<typeof itSupportServiceSchema>;

const supportCategoryOptions: SelectOption[] = [
  { value: 'helpdesk_support', label: 'Helpdesk Support' },
  { value: 'system_admin', label: 'System Administration' },
  { value: 'network_support', label: 'Network Support' },
  { value: 'cloud_support', label: 'Cloud Support' },
  { value: 'cybersecurity_support', label: 'Cybersecurity Support' },
  { value: 'application_support', label: 'Application Support' }
];

const supportModelOptions: SelectOption[] = [
  { value: 'ticket_based', label: 'Ticket Based' },
  { value: 'retainer', label: 'Monthly Retainer' },
  { value: 'managed_services', label: 'Managed Services' },
  { value: 'hybrid', label: 'Hybrid Model' }
];

const clientTypeOptions: SelectOption[] = [
  { value: 'individual', label: 'Individual' },
  { value: 'startup', label: 'Startup' },
  { value: 'sme', label: 'SME' },
  { value: 'enterprise', label: 'Enterprise' }
];

const platformCoverageOptions: SelectOption[] = [
  { value: 'windows', label: 'Windows' },
  { value: 'linux', label: 'Linux' },
  { value: 'macos', label: 'macOS' },
  { value: 'cloud_mixed', label: 'Cloud / Mixed Environments' }
];

const yesNoOptions: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const supportHoursModelOptions: SelectOption[] = [
  { value: 'business_hours', label: 'Business Hours' },
  { value: 'extended_hours', label: 'Extended Hours' },
  { value: '24x7', label: '24x7 Support' }
];

const escalationSupportLevelOptions: SelectOption[] = [
  { value: 'l1_only', label: 'L1 Support Only' },
  { value: 'l1_l2', label: 'L1 + L2 Support' },
  { value: 'l1_l2_l3', label: 'L1 + L2 + L3 Support' }
];

const taxClassOptions: SelectOption[] = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

const AddITSupportServicesPage: FC<AddITSupportServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<ITSupportFormData>({
    resolver: zodResolver(itSupportServiceSchema),
    defaultValues: {
      supportCategory: '',
      supportModel: 'retainer',
      clientType: 'sme',
      platformCoverage: 'cloud_mixed',
      remoteSupportOnly: 'yes',
      supportHoursModel: 'business_hours',
      firstResponseSlaMinutes: 30,
      resolutionSlaHours: 8,
      monitoringIncluded: 'yes',
      backupManagementIncluded: 'yes',
      securitySupportIncluded: 'yes',
      onsiteVisitAvailable: 'no',
      escalationSupportLevel: 'l1_l2',
      monthlyTicketLimit: 30,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: ITSupportFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'online_service',
        sellerSubType: 'it_support',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('IT Support Service Payload:', payload);
      toast.success('IT support service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add IT support service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add IT & Tech Support Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Online Service Provider • Subcategory: IT & Tech Support
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save IT Support Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Support Category *" options={supportCategoryOptions} {...register('supportCategory')} error={errors.supportCategory?.message} />
          <FormSelect label="Support Model *" options={supportModelOptions} {...register('supportModel')} error={errors.supportModel?.message} />
          <FormSelect label="Client Type *" options={clientTypeOptions} {...register('clientType')} error={errors.clientType?.message} />
          <FormSelect label="Platform Coverage *" options={platformCoverageOptions} {...register('platformCoverage')} error={errors.platformCoverage?.message} />
          <FormSelect label="Remote Support Only *" options={yesNoOptions} {...register('remoteSupportOnly')} error={errors.remoteSupportOnly?.message} />
          <FormSelect label="Support Hours Model *" options={supportHoursModelOptions} {...register('supportHoursModel')} error={errors.supportHoursModel?.message} />
          <FormInput type="number" label="First Response SLA (Minutes) *" {...register('firstResponseSlaMinutes', { valueAsNumber: true })} error={errors.firstResponseSlaMinutes?.message} />
          <FormInput type="number" label="Resolution SLA (Hours) *" {...register('resolutionSlaHours', { valueAsNumber: true })} error={errors.resolutionSlaHours?.message} />
          <FormInput label="Ticketing System *" placeholder="e.g. Freshdesk / Jira Service Management" {...register('ticketingSystemUsed')} error={errors.ticketingSystemUsed?.message} />
          <FormSelect label="Monitoring Included *" options={yesNoOptions} {...register('monitoringIncluded')} error={errors.monitoringIncluded?.message} />
          <FormSelect label="Backup Management Included *" options={yesNoOptions} {...register('backupManagementIncluded')} error={errors.backupManagementIncluded?.message} />
          <FormSelect label="Security Support Included *" options={yesNoOptions} {...register('securitySupportIncluded')} error={errors.securitySupportIncluded?.message} />
          <FormSelect label="Onsite Visit Available *" options={yesNoOptions} {...register('onsiteVisitAvailable')} error={errors.onsiteVisitAvailable?.message} />
          <FormSelect label="Escalation Support Level *" options={escalationSupportLevelOptions} {...register('escalationSupportLevel')} error={errors.escalationSupportLevel?.message} />
          <FormInput type="number" label="Monthly Ticket Limit *" {...register('monthlyTicketLimit', { valueAsNumber: true })} error={errors.monthlyTicketLimit?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe support scope, response times, escalation procedures, and ticket management process..."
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

export default AddITSupportServicesPage;
