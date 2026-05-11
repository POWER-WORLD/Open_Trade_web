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

interface AddBPOServicesPageProps {
  editPayload?: EditPayload;
}

const bpoServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  deliveryModel: z.string().min(1, 'Please select delivery model'),
  primaryBpoFocus: z.string().min(1, 'Please select primary BPO focus'),
  secondaryBpoFocus: z.string().min(1, 'Please select secondary BPO focus'),
  supportCoverageWindow: z.string().min(1, 'Please select support coverage window'),
  serviceRegion: z.string().min(1, 'Please select service region'),
  targetClientType: z.string().min(1, 'Please select target client type'),
  operationsTeamSize: z.number().int().min(1, 'Operations team size must be at least 1'),
  yearsInOperation: z.number().int().min(0, 'Years in operation cannot be negative'),
  processMappingIncluded: z.string().min(1, 'Please select process mapping option'),
  transitionManagementIncluded: z.string().min(1, 'Please select transition management option'),
  qualityAssuranceIncluded: z.string().min(1, 'Please select quality assurance option'),
  trainingEnablementIncluded: z.string().min(1, 'Please select training enablement option'),
  reportingDashboardIncluded: z.string().min(1, 'Please select reporting dashboard option'),
  complianceMonitoringIncluded: z.string().min(1, 'Please select compliance monitoring option'),
  dedicatedAccountManagerIncluded: z.string().min(1, 'Please select dedicated account manager option'),
  averageOnboardingDays: z.number().int().min(1, 'Onboarding timeline must be at least 1 day'),
  firstResponseSlaMinutes: z.number().int().min(1, 'First response SLA must be at least 1 minute'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  monthlyServiceFee: z.number().min(0, 'Monthly service fee cannot be negative').optional(),
  processSetupFee: z.number().min(0, 'Process setup fee cannot be negative').optional(),
  perTicketOrCaseFee: z.number().min(0, 'Per ticket/case fee cannot be negative').optional(),
  surgeSupportSurcharge: z.number().min(0, 'Surge support surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type BPOFormData = z.infer<typeof bpoServiceSchema>;

const deliveryModelOptions: SelectOption[] = [
  { value: 'fully_outsourced', label: 'Fully Outsourced' },
  { value: 'co_managed', label: 'Co-Managed BPO' },
  { value: 'project_based', label: 'Project-Based Outsourcing' },
  { value: 'staff_augmentation', label: 'Staff Augmentation' },
  { value: 'hybrid_model', label: 'Hybrid Model' }
];

const bpoFocusOptions: SelectOption[] = [
  { value: 'customer_support', label: 'Customer Support' },
  { value: 'back_office_operations', label: 'Back-Office Operations' },
  { value: 'finance_accounting_process', label: 'Finance & Accounting Process' },
  { value: 'hr_operations', label: 'HR Operations' },
  { value: 'data_processing', label: 'Data Processing' },
  { value: 'mixed_bpo_services', label: 'Mixed BPO Services' }
];

const supportCoverageOptions: SelectOption[] = [
  { value: 'business_hours', label: 'Business Hours' },
  { value: 'extended_hours', label: 'Extended Hours' },
  { value: '24x7', label: '24x7' }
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
  { value: 'high_volume_operations', label: 'High-Volume Operations' },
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

const AddBPOServicesPage: FC<AddBPOServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<BPOFormData>({
    resolver: zodResolver(bpoServiceSchema),
    defaultValues: {
      deliveryModel: '',
      primaryBpoFocus: '',
      secondaryBpoFocus: '',
      supportCoverageWindow: 'extended_hours',
      serviceRegion: 'national',
      targetClientType: 'enterprise',
      operationsTeamSize: 20,
      yearsInOperation: 0,
      processMappingIncluded: 'yes',
      transitionManagementIncluded: 'yes',
      qualityAssuranceIncluded: 'yes',
      trainingEnablementIncluded: 'yes',
      reportingDashboardIncluded: 'yes',
      complianceMonitoringIncluded: 'yes',
      dedicatedAccountManagerIncluded: 'yes',
      averageOnboardingDays: 14,
      firstResponseSlaMinutes: 30,
      responseSlaHours: 2,
      communicationChannel: 'ticketing_portal',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: BPOFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'enterprise_service',
        sellerSubType: 'bpo_services',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('BPO Service Payload:', payload);
      toast.success('BPO service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add BPO service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add BPO Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Enterprise Service Provider • Subcategory: BPO / Outsourcing Services
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save BPO Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Delivery Model *" options={deliveryModelOptions} {...register('deliveryModel')} error={errors.deliveryModel?.message} />
          <FormSelect label="Primary BPO Focus *" options={bpoFocusOptions} {...register('primaryBpoFocus')} error={errors.primaryBpoFocus?.message} />
          <FormSelect label="Secondary BPO Focus *" options={bpoFocusOptions} {...register('secondaryBpoFocus')} error={errors.secondaryBpoFocus?.message} />
          <FormSelect label="Support Coverage Window *" options={supportCoverageOptions} {...register('supportCoverageWindow')} error={errors.supportCoverageWindow?.message} />
          <FormSelect label="Service Region *" options={serviceRegionOptions} {...register('serviceRegion')} error={errors.serviceRegion?.message} />
          <FormSelect label="Target Client Type *" options={targetClientTypeOptions} {...register('targetClientType')} error={errors.targetClientType?.message} />
          <FormInput type="number" label="Operations Team Size *" {...register('operationsTeamSize', { valueAsNumber: true })} error={errors.operationsTeamSize?.message} />
          <FormInput type="number" label="Years in Operation *" {...register('yearsInOperation', { valueAsNumber: true })} error={errors.yearsInOperation?.message} />
          <FormSelect label="Process Mapping Included *" options={yesNoOptions} {...register('processMappingIncluded')} error={errors.processMappingIncluded?.message} />
          <FormSelect label="Transition Management Included *" options={yesNoOptions} {...register('transitionManagementIncluded')} error={errors.transitionManagementIncluded?.message} />
          <FormSelect label="Quality Assurance Included *" options={yesNoOptions} {...register('qualityAssuranceIncluded')} error={errors.qualityAssuranceIncluded?.message} />
          <FormSelect label="Training Enablement Included *" options={yesNoOptions} {...register('trainingEnablementIncluded')} error={errors.trainingEnablementIncluded?.message} />
          <FormSelect label="Reporting Dashboard Included *" options={yesNoOptions} {...register('reportingDashboardIncluded')} error={errors.reportingDashboardIncluded?.message} />
          <FormSelect label="Compliance Monitoring Included *" options={yesNoOptions} {...register('complianceMonitoringIncluded')} error={errors.complianceMonitoringIncluded?.message} />
          <FormSelect label="Dedicated Account Manager Included *" options={yesNoOptions} {...register('dedicatedAccountManagerIncluded')} error={errors.dedicatedAccountManagerIncluded?.message} />
          <FormInput type="number" label="Average Onboarding (Days) *" {...register('averageOnboardingDays', { valueAsNumber: true })} error={errors.averageOnboardingDays?.message} />
          <FormInput type="number" label="First Response SLA (Minutes) *" {...register('firstResponseSlaMinutes', { valueAsNumber: true })} error={errors.firstResponseSlaMinutes?.message} />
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
          placeholder="Describe BPO operations, process workflows, quality standards, and SLAs..."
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

export default AddBPOServicesPage;
