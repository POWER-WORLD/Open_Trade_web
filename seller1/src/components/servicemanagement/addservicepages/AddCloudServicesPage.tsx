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

interface AddCloudServicesPageProps {
  editPayload?: EditPayload;
}

const cloudServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  deliveryModel: z.string().min(1, 'Please select delivery model'),
  primaryCloudFocus: z.string().min(1, 'Please select primary cloud focus'),
  secondaryCloudFocus: z.string().min(1, 'Please select secondary cloud focus'),
  cloudPlatformSpecialization: z.string().min(1, 'Please select cloud platform specialization'),
  serviceRegion: z.string().min(1, 'Please select service region'),
  targetClientType: z.string().min(1, 'Please select target client type'),
  engineerTeamSize: z.number().int().min(1, 'Engineer team size must be at least 1'),
  yearsInOperation: z.number().int().min(0, 'Years in operation cannot be negative'),
  cloudAssessmentIncluded: z.string().min(1, 'Please select cloud assessment option'),
  migrationIncluded: z.string().min(1, 'Please select migration option'),
  architectureDesignIncluded: z.string().min(1, 'Please select architecture design option'),
  costOptimizationIncluded: z.string().min(1, 'Please select cost optimization option'),
  managedOperationsIncluded: z.string().min(1, 'Please select managed operations option'),
  securityComplianceIncluded: z.string().min(1, 'Please select security & compliance option'),
  backupDisasterRecoveryIncluded: z.string().min(1, 'Please select backup/DR option'),
  averageImplementationWeeks: z.number().int().min(1, 'Implementation must be at least 1 week'),
  uptimeSlaPercentage: z.number().min(90, 'Uptime SLA should be at least 90%').max(100, 'Uptime SLA cannot exceed 100%'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  monthlyManagedServiceFee: z.number().min(0, 'Monthly managed service fee cannot be negative').optional(),
  migrationSetupFee: z.number().min(0, 'Migration setup fee cannot be negative').optional(),
  cloudToolingFee: z.number().min(0, 'Cloud tooling fee cannot be negative').optional(),
  emergencySupportSurcharge: z.number().min(0, 'Emergency support surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type CloudFormData = z.infer<typeof cloudServiceSchema>;

const deliveryModelOptions: SelectOption[] = [
  { value: 'fully_managed', label: 'Fully Managed Cloud Service' },
  { value: 'co_managed', label: 'Co-Managed Cloud Service' },
  { value: 'project_implementation', label: 'Project Implementation' },
  { value: 'advisory_plus_support', label: 'Advisory + Support' },
  { value: 'hybrid_model', label: 'Hybrid Model' }
];

const cloudFocusOptions: SelectOption[] = [
  { value: 'cloud_migration', label: 'Cloud Migration' },
  { value: 'cloud_native_architecture', label: 'Cloud Native Architecture' },
  { value: 'cloud_operations', label: 'Cloud Operations' },
  { value: 'devops_automation', label: 'DevOps & Automation' },
  { value: 'cloud_security', label: 'Cloud Security' },
  { value: 'mixed_cloud_services', label: 'Mixed Cloud Services' }
];

const cloudPlatformOptions: SelectOption[] = [
  { value: 'aws', label: 'AWS' },
  { value: 'azure', label: 'Microsoft Azure' },
  { value: 'gcp', label: 'Google Cloud Platform' },
  { value: 'multi_cloud', label: 'Multi-Cloud' },
  { value: 'hybrid_cloud', label: 'Hybrid Cloud' }
];

const serviceRegionOptions: SelectOption[] = [
  { value: 'local', label: 'Local' },
  { value: 'national', label: 'National' },
  { value: 'global', label: 'Global' }
];

const targetClientTypeOptions: SelectOption[] = [
  { value: 'smb', label: 'SMB' },
  { value: 'mid_market', label: 'Mid-Market' },
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'regulated_industry', label: 'Regulated Industry' },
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

const AddCloudServicesPage: FC<AddCloudServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<CloudFormData>({
    resolver: zodResolver(cloudServiceSchema),
    defaultValues: {
      deliveryModel: '',
      primaryCloudFocus: '',
      secondaryCloudFocus: '',
      cloudPlatformSpecialization: 'multi_cloud',
      serviceRegion: 'national',
      targetClientType: 'enterprise',
      engineerTeamSize: 8,
      yearsInOperation: 0,
      cloudAssessmentIncluded: 'yes',
      migrationIncluded: 'yes',
      architectureDesignIncluded: 'yes',
      costOptimizationIncluded: 'yes',
      managedOperationsIncluded: 'yes',
      securityComplianceIncluded: 'yes',
      backupDisasterRecoveryIncluded: 'yes',
      averageImplementationWeeks: 5,
      uptimeSlaPercentage: 99.5,
      responseSlaHours: 4,
      communicationChannel: 'ticketing_portal',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: CloudFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'enterprise_service',
        sellerSubType: 'cloud_services',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Cloud Service Payload:', payload);
      toast.success('Cloud service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add cloud service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Cloud Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Enterprise Service Provider • Subcategory: Cloud Services
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Cloud Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Delivery Model *" options={deliveryModelOptions} {...register('deliveryModel')} error={errors.deliveryModel?.message} />
          <FormSelect label="Primary Cloud Focus *" options={cloudFocusOptions} {...register('primaryCloudFocus')} error={errors.primaryCloudFocus?.message} />
          <FormSelect label="Secondary Cloud Focus *" options={cloudFocusOptions} {...register('secondaryCloudFocus')} error={errors.secondaryCloudFocus?.message} />
          <FormSelect label="Cloud Platform Specialization *" options={cloudPlatformOptions} {...register('cloudPlatformSpecialization')} error={errors.cloudPlatformSpecialization?.message} />
          <FormSelect label="Service Region *" options={serviceRegionOptions} {...register('serviceRegion')} error={errors.serviceRegion?.message} />
          <FormSelect label="Target Client Type *" options={targetClientTypeOptions} {...register('targetClientType')} error={errors.targetClientType?.message} />
          <FormInput type="number" label="Engineer Team Size *" {...register('engineerTeamSize', { valueAsNumber: true })} error={errors.engineerTeamSize?.message} />
          <FormInput type="number" label="Years in Operation *" {...register('yearsInOperation', { valueAsNumber: true })} error={errors.yearsInOperation?.message} />
          <FormSelect label="Cloud Assessment Included *" options={yesNoOptions} {...register('cloudAssessmentIncluded')} error={errors.cloudAssessmentIncluded?.message} />
          <FormSelect label="Migration Included *" options={yesNoOptions} {...register('migrationIncluded')} error={errors.migrationIncluded?.message} />
          <FormSelect label="Architecture Design Included *" options={yesNoOptions} {...register('architectureDesignIncluded')} error={errors.architectureDesignIncluded?.message} />
          <FormSelect label="Cost Optimization Included *" options={yesNoOptions} {...register('costOptimizationIncluded')} error={errors.costOptimizationIncluded?.message} />
          <FormSelect label="Managed Operations Included *" options={yesNoOptions} {...register('managedOperationsIncluded')} error={errors.managedOperationsIncluded?.message} />
          <FormSelect label="Security & Compliance Included *" options={yesNoOptions} {...register('securityComplianceIncluded')} error={errors.securityComplianceIncluded?.message} />
          <FormSelect label="Backup / Disaster Recovery Included *" options={yesNoOptions} {...register('backupDisasterRecoveryIncluded')} error={errors.backupDisasterRecoveryIncluded?.message} />
          <FormInput type="number" label="Average Implementation (Weeks) *" {...register('averageImplementationWeeks', { valueAsNumber: true })} error={errors.averageImplementationWeeks?.message} />
          <FormInput type="number" step="0.1" label="Uptime SLA (%) *" {...register('uptimeSlaPercentage', { valueAsNumber: true })} error={errors.uptimeSlaPercentage?.message} />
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
          placeholder="Describe cloud infrastructure, migration approach, security posture, compliance standards, and ongoing support..."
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

export default AddCloudServicesPage;
