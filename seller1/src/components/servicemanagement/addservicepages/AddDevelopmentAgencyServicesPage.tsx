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

interface AddDevelopmentAgencyServicesPageProps {
  editPayload?: EditPayload;
}

const developmentAgencyServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  agencyModel: z.string().min(1, 'Please select agency model'),
  primaryDevelopmentFocus: z.string().min(1, 'Please select primary development focus'),
  secondaryDevelopmentFocus: z.string().min(1, 'Please select secondary development focus'),
  techStackSpecialization: z.string().min(1, 'Please select tech stack specialization'),
  serviceRegion: z.string().min(1, 'Please select service region'),
  targetClientType: z.string().min(1, 'Please select target client type'),
  teamSize: z.number().int().min(1, 'Team size must be at least 1'),
  yearsInOperation: z.number().int().min(0, 'Years in operation cannot be negative'),
  projectManagementIncluded: z.string().min(1, 'Please select project management option'),
  uiuxSupportIncluded: z.string().min(1, 'Please select UI/UX support option'),
  qaTestingIncluded: z.string().min(1, 'Please select QA testing option'),
  devopsSupportIncluded: z.string().min(1, 'Please select DevOps support option'),
  maintenanceSupportIncluded: z.string().min(1, 'Please select maintenance support option'),
  securityReviewIncluded: z.string().min(1, 'Please select security review option'),
  codeHandoverIncluded: z.string().min(1, 'Please select code handover option'),
  averageDeliveryWeeks: z.number().int().min(1, 'Delivery weeks must be at least 1'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  monthlyRetainerFee: z.number().min(0, 'Monthly retainer fee cannot be negative').optional(),
  sprintBaseFee: z.number().min(0, 'Sprint base fee cannot be negative').optional(),
  deploymentSupportFee: z.number().min(0, 'Deployment support fee cannot be negative').optional(),
  rushDeliverySurcharge: z.number().min(0, 'Rush delivery surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type DevelopmentAgencyFormData = z.infer<typeof developmentAgencyServiceSchema>;

const agencyModelOptions: SelectOption[] = [
  { value: 'full_stack_partner', label: 'Full-Stack Development Partner' },
  { value: 'product_engineering', label: 'Product Engineering Agency' },
  { value: 'staff_augmented_delivery', label: 'Staff-Augmented Delivery Agency' },
  { value: 'mvp_specialist', label: 'MVP Specialist Agency' },
  { value: 'enterprise_software_house', label: 'Enterprise Software House' }
];

const developmentFocusOptions: SelectOption[] = [
  { value: 'web_platforms', label: 'Web Platforms' },
  { value: 'mobile_applications', label: 'Mobile Applications' },
  { value: 'ecommerce_systems', label: 'E-commerce Systems' },
  { value: 'saas_products', label: 'SaaS Products' },
  { value: 'enterprise_applications', label: 'Enterprise Applications' },
  { value: 'api_microservices', label: 'API & Microservices' }
];

const techStackOptions: SelectOption[] = [
  { value: 'javascript_typescript', label: 'JavaScript / TypeScript' },
  { value: 'python', label: 'Python Stack' },
  { value: 'java_dotnet', label: 'Java / .NET Stack' },
  { value: 'php_laravel', label: 'PHP / Laravel' },
  { value: 'mixed_stack', label: 'Mixed Stack' }
];

const serviceRegionOptions: SelectOption[] = [
  { value: 'local', label: 'Local' },
  { value: 'national', label: 'National' },
  { value: 'global', label: 'Global' }
];

const targetClientTypeOptions: SelectOption[] = [
  { value: 'startup', label: 'Startup' },
  { value: 'smb', label: 'SMB' },
  { value: 'mid_market', label: 'Mid-Market' },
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

const AddDevelopmentAgencyServicesPage: FC<AddDevelopmentAgencyServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<DevelopmentAgencyFormData>({
    resolver: zodResolver(developmentAgencyServiceSchema),
    defaultValues: {
      agencyModel: '',
      primaryDevelopmentFocus: '',
      secondaryDevelopmentFocus: '',
      techStackSpecialization: 'javascript_typescript',
      serviceRegion: 'national',
      targetClientType: 'smb',
      teamSize: 8,
      yearsInOperation: 0,
      projectManagementIncluded: 'yes',
      uiuxSupportIncluded: 'yes',
      qaTestingIncluded: 'yes',
      devopsSupportIncluded: 'yes',
      maintenanceSupportIncluded: 'yes',
      securityReviewIncluded: 'yes',
      codeHandoverIncluded: 'yes',
      averageDeliveryWeeks: 4,
      responseSlaHours: 8,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: DevelopmentAgencyFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'agency',
        sellerSubType: 'development',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Development Agency Service Payload:', payload);
      toast.success('Development agency service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add development agency service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Development Agency Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Agency • Subcategory: Development
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Development Agency Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Agency Model *" options={agencyModelOptions} {...register('agencyModel')} error={errors.agencyModel?.message} />
          <FormSelect label="Primary Development Focus *" options={developmentFocusOptions} {...register('primaryDevelopmentFocus')} error={errors.primaryDevelopmentFocus?.message} />
          <FormSelect label="Secondary Development Focus *" options={developmentFocusOptions} {...register('secondaryDevelopmentFocus')} error={errors.secondaryDevelopmentFocus?.message} />
          <FormSelect label="Tech Stack Specialization *" options={techStackOptions} {...register('techStackSpecialization')} error={errors.techStackSpecialization?.message} />
          <FormSelect label="Service Region *" options={serviceRegionOptions} {...register('serviceRegion')} error={errors.serviceRegion?.message} />
          <FormSelect label="Target Client Type *" options={targetClientTypeOptions} {...register('targetClientType')} error={errors.targetClientType?.message} />
          <FormInput type="number" label="Team Size *" {...register('teamSize', { valueAsNumber: true })} error={errors.teamSize?.message} />
          <FormInput type="number" label="Years in Operation *" {...register('yearsInOperation', { valueAsNumber: true })} error={errors.yearsInOperation?.message} />
          <FormSelect label="Project Management Included *" options={yesNoOptions} {...register('projectManagementIncluded')} error={errors.projectManagementIncluded?.message} />
          <FormSelect label="UI/UX Support Included *" options={yesNoOptions} {...register('uiuxSupportIncluded')} error={errors.uiuxSupportIncluded?.message} />
          <FormSelect label="QA Testing Included *" options={yesNoOptions} {...register('qaTestingIncluded')} error={errors.qaTestingIncluded?.message} />
          <FormSelect label="DevOps Support Included *" options={yesNoOptions} {...register('devopsSupportIncluded')} error={errors.devopsSupportIncluded?.message} />
          <FormSelect label="Maintenance Support Included *" options={yesNoOptions} {...register('maintenanceSupportIncluded')} error={errors.maintenanceSupportIncluded?.message} />
          <FormSelect label="Security Review Included *" options={yesNoOptions} {...register('securityReviewIncluded')} error={errors.securityReviewIncluded?.message} />
          <FormSelect label="Code Handover Included *" options={yesNoOptions} {...register('codeHandoverIncluded')} error={errors.codeHandoverIncluded?.message} />
          <FormInput type="number" label="Average Delivery (Weeks) *" {...register('averageDeliveryWeeks', { valueAsNumber: true })} error={errors.averageDeliveryWeeks?.message} />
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
          placeholder="Describe development methodology, technology stack, quality assurance process, and post-launch support..."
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

export default AddDevelopmentAgencyServicesPage;
