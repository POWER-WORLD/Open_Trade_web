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

interface AddAppDevelopmentServicesPageProps {
  editPayload?: EditPayload;
}

const appDevelopmentServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  appDevelopmentType: z.string().min(1, 'Please select app development type'),
  targetPlatform: z.string().min(1, 'Please select target platform'),
  appCategory: z.string().min(1, 'Please select app category'),
  targetBusinessType: z.string().min(1, 'Please select target business type'),
  expertiseLevel: z.string().min(1, 'Please select expertise level'),
  yearsOfExperience: z.number().int().min(0, 'Experience cannot be negative'),
  preferredTechStack: z.string().min(2, 'Please provide preferred tech stack'),
  uiUxDesignIncluded: z.string().min(1, 'Please select UI/UX design option'),
  backendDevelopmentIncluded: z.string().min(1, 'Please select backend support option'),
  apiIntegrationIncluded: z.string().min(1, 'Please select API integration option'),
  paymentGatewayIncluded: z.string().min(1, 'Please select payment gateway option'),
  analyticsIntegrationIncluded: z.string().min(1, 'Please select analytics integration option'),
  appStoreDeploymentIncluded: z.string().min(1, 'Please select app store deployment option'),
  maintenanceSupportIncluded: z.string().min(1, 'Please select maintenance support option'),
  revisionsIncluded: z.number().int().min(0, 'Revisions included cannot be negative'),
  estimatedDeliveryDays: z.number().int().min(1, 'Estimated delivery should be at least 1 day'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  projectStartingPrice: z.number().min(0, 'Project starting price cannot be negative').optional(),
  hourlyRate: z.number().min(0, 'Hourly rate cannot be negative').optional(),
  maintenanceMonthlyFee: z.number().min(0, 'Maintenance monthly fee cannot be negative').optional(),
  rushDeliverySurcharge: z.number().min(0, 'Rush delivery surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type AppDevelopmentFormData = z.infer<typeof appDevelopmentServiceSchema>;

const appDevelopmentTypeOptions: SelectOption[] = [
  { value: 'native_android', label: 'Native Android Development' },
  { value: 'native_ios', label: 'Native iOS Development' },
  { value: 'cross_platform', label: 'Cross-platform App Development' },
  { value: 'hybrid_app', label: 'Hybrid App Development' },
  { value: 'progressive_web_app', label: 'Progressive Web App (PWA)' }
];

const targetPlatformOptions: SelectOption[] = [
  { value: 'android', label: 'Android' },
  { value: 'ios', label: 'iOS' },
  { value: 'both', label: 'Both Android & iOS' },
  { value: 'web_mobile', label: 'Web + Mobile' }
];

const appCategoryOptions: SelectOption[] = [
  { value: 'business_app', label: 'Business App' },
  { value: 'ecommerce_app', label: 'E-commerce App' },
  { value: 'education_app', label: 'Education App' },
  { value: 'health_fitness_app', label: 'Health & Fitness App' },
  { value: 'social_networking_app', label: 'Social Networking App' },
  { value: 'custom_saas_app', label: 'Custom SaaS App' }
];

const targetBusinessTypeOptions: SelectOption[] = [
  { value: 'individual', label: 'Individual' },
  { value: 'startup', label: 'Startup' },
  { value: 'sme', label: 'SME' },
  { value: 'enterprise', label: 'Enterprise' }
];

const expertiseLevelOptions: SelectOption[] = [
  { value: 'junior', label: 'Junior' },
  { value: 'mid_level', label: 'Mid-level' },
  { value: 'senior', label: 'Senior' },
  { value: 'expert', label: 'Expert' }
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

const AddAppDevelopmentServicesPage: FC<AddAppDevelopmentServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<AppDevelopmentFormData>({
    resolver: zodResolver(appDevelopmentServiceSchema),
    defaultValues: {
      appDevelopmentType: '',
      targetPlatform: 'both',
      appCategory: '',
      targetBusinessType: 'startup',
      expertiseLevel: 'mid_level',
      yearsOfExperience: 0,
      uiUxDesignIncluded: 'yes',
      backendDevelopmentIncluded: 'yes',
      apiIntegrationIncluded: 'yes',
      paymentGatewayIncluded: 'no',
      analyticsIntegrationIncluded: 'yes',
      appStoreDeploymentIncluded: 'yes',
      maintenanceSupportIncluded: 'yes',
      revisionsIncluded: 2,
      estimatedDeliveryDays: 21,
      responseSlaHours: 12,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: AppDevelopmentFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'freelancer',
        sellerSubType: 'app_development',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('App Development Service Payload:', payload);
      toast.success('App development service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add app development service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add App Development Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Freelancer • Subcategory: App Development
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save App Development Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="App Development Type *" options={appDevelopmentTypeOptions} {...register('appDevelopmentType')} error={errors.appDevelopmentType?.message} />
          <FormSelect label="Target Platform *" options={targetPlatformOptions} {...register('targetPlatform')} error={errors.targetPlatform?.message} />
          <FormSelect label="App Category *" options={appCategoryOptions} {...register('appCategory')} error={errors.appCategory?.message} />
          <FormSelect label="Target Business Type *" options={targetBusinessTypeOptions} {...register('targetBusinessType')} error={errors.targetBusinessType?.message} />
          <FormSelect label="Expertise Level *" options={expertiseLevelOptions} {...register('expertiseLevel')} error={errors.expertiseLevel?.message} />
          <FormInput type="number" label="Years of Experience *" {...register('yearsOfExperience', { valueAsNumber: true })} error={errors.yearsOfExperience?.message} />
          <FormInput label="Preferred Tech Stack *" placeholder="e.g. Flutter, React Native, Node.js" {...register('preferredTechStack')} error={errors.preferredTechStack?.message} />
          <FormSelect label="UI/UX Design Included *" options={yesNoOptions} {...register('uiUxDesignIncluded')} error={errors.uiUxDesignIncluded?.message} />
          <FormSelect label="Backend Development Included *" options={yesNoOptions} {...register('backendDevelopmentIncluded')} error={errors.backendDevelopmentIncluded?.message} />
          <FormSelect label="API Integration Included *" options={yesNoOptions} {...register('apiIntegrationIncluded')} error={errors.apiIntegrationIncluded?.message} />
          <FormSelect label="Payment Gateway Included *" options={yesNoOptions} {...register('paymentGatewayIncluded')} error={errors.paymentGatewayIncluded?.message} />
          <FormSelect label="Analytics Integration Included *" options={yesNoOptions} {...register('analyticsIntegrationIncluded')} error={errors.analyticsIntegrationIncluded?.message} />
          <FormSelect label="App Store Deployment Included *" options={yesNoOptions} {...register('appStoreDeploymentIncluded')} error={errors.appStoreDeploymentIncluded?.message} />
          <FormSelect label="Maintenance Support Included *" options={yesNoOptions} {...register('maintenanceSupportIncluded')} error={errors.maintenanceSupportIncluded?.message} />
          <FormInput type="number" label="Revisions Included *" {...register('revisionsIncluded', { valueAsNumber: true })} error={errors.revisionsIncluded?.message} />
          <FormInput type="number" label="Estimated Delivery (Days) *" {...register('estimatedDeliveryDays', { valueAsNumber: true })} error={errors.estimatedDeliveryDays?.message} />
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
          placeholder="Describe development approach, tech stack, testing methodology, and support model..."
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

export default AddAppDevelopmentServicesPage;
