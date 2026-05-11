import React, { FC, useState } from 'react';
import { UseFormRegister, FieldValues, UseFormHandleSubmit, UseFormSetValue, UseFormWatch, UseFormReset, FieldErrors, UseFormFormState } from 'react-hook-form';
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

interface AddWebDevelopmentServicesPageProps {
  editPayload?: EditPayload;
}

// Zod schema
const webDevelopmentServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  webDevelopmentType: z.string().min(1, 'Please select web development type'),
  projectCategory: z.string().min(1, 'Please select project category'),
  targetBusinessType: z.string().min(1, 'Please select target business type'),
  expertiseLevel: z.string().min(1, 'Please select expertise level'),
  yearsOfExperience: z.number().int().min(0, 'Experience cannot be negative'),
  preferredTechStack: z.string().min(2, 'Please provide preferred tech stack'),
  deploymentSupportIncluded: z.string().min(1, 'Please select deployment support option'),
  maintenanceSupportIncluded: z.string().min(1, 'Please select maintenance support option'),
  seoBasicsIncluded: z.string().min(1, 'Please select SEO basics option'),
  cmsIntegrationIncluded: z.string().min(1, 'Please select CMS integration option'),
  ecommerceSupportIncluded: z.string().min(1, 'Please select e-commerce support option'),
  uiUxDesignIncluded: z.string().min(1, 'Please select UI/UX design option'),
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

type WebDevelopmentFormData = z.infer<typeof webDevelopmentServiceSchema>;

// Options
const webDevelopmentTypeOptions: SelectOption[] = [
  { value: 'frontend_development', label: 'Frontend Development' },
  { value: 'backend_development', label: 'Backend Development' },
  { value: 'fullstack_development', label: 'Full Stack Development' },
  { value: 'wordpress_development', label: 'WordPress Development' },
  { value: 'shopify_development', label: 'Shopify Development' },
  { value: 'custom_web_app', label: 'Custom Web Application' }
];

const projectCategoryOptions: SelectOption[] = [
  { value: 'business_website', label: 'Business Website' },
  { value: 'portfolio_website', label: 'Portfolio Website' },
  { value: 'ecommerce_website', label: 'E-commerce Website' },
  { value: 'saas_platform', label: 'SaaS Platform' },
  { value: 'landing_page', label: 'Landing Page' }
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

// Component
const AddWebDevelopmentServicesPage: FC<AddWebDevelopmentServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<WebDevelopmentFormData>({
    resolver: zodResolver(webDevelopmentServiceSchema),
    defaultValues: {
      webDevelopmentType: '',
      projectCategory: '',
      targetBusinessType: 'startup',
      expertiseLevel: 'mid_level',
      yearsOfExperience: 0,
      deploymentSupportIncluded: 'yes',
      maintenanceSupportIncluded: 'yes',
      seoBasicsIncluded: 'yes',
      cmsIntegrationIncluded: 'no',
      ecommerceSupportIncluded: 'no',
      uiUxDesignIncluded: 'yes',
      revisionsIncluded: 2,
      estimatedDeliveryDays: 14,
      responseSlaHours: 12,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: WebDevelopmentFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'freelancer',
        sellerSubType: 'web_development',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Web Development Service Payload:', payload);
      toast.success('Web development service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add web development service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Web Development Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Freelancer • Subcategory: Web Development
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Web Development Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Web Development Type *" options={webDevelopmentTypeOptions} {...register('webDevelopmentType')} error={errors.webDevelopmentType?.message} />
          <FormSelect label="Project Category *" options={projectCategoryOptions} {...register('projectCategory')} error={errors.projectCategory?.message} />
          <FormSelect label="Target Business Type *" options={targetBusinessTypeOptions} {...register('targetBusinessType')} error={errors.targetBusinessType?.message} />
          <FormSelect label="Expertise Level *" options={expertiseLevelOptions} {...register('expertiseLevel')} error={errors.expertiseLevel?.message} />
          <FormInput type="number" label="Years of Experience *" {...register('yearsOfExperience', { valueAsNumber: true })} error={errors.yearsOfExperience?.message} />
          <FormInput label="Preferred Tech Stack *" placeholder="e.g. React, Node.js, PostgreSQL" {...register('preferredTechStack')} error={errors.preferredTechStack?.message} />
          <FormSelect label="Deployment Support Included *" options={yesNoOptions} {...register('deploymentSupportIncluded')} error={errors.deploymentSupportIncluded?.message} />
          <FormSelect label="Maintenance Support Included *" options={yesNoOptions} {...register('maintenanceSupportIncluded')} error={errors.maintenanceSupportIncluded?.message} />
          <FormSelect label="SEO Basics Included *" options={yesNoOptions} {...register('seoBasicsIncluded')} error={errors.seoBasicsIncluded?.message} />
          <FormSelect label="CMS Integration Included *" options={yesNoOptions} {...register('cmsIntegrationIncluded')} error={errors.cmsIntegrationIncluded?.message} />
          <FormSelect label="E-commerce Support Included *" options={yesNoOptions} {...register('ecommerceSupportIncluded')} error={errors.ecommerceSupportIncluded?.message} />
          <FormSelect label="UI/UX Design Included *" options={yesNoOptions} {...register('uiUxDesignIncluded')} error={errors.uiUxDesignIncluded?.message} />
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
          placeholder="Describe development process, milestones, post-delivery support, and exclusions..."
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

export default AddWebDevelopmentServicesPage;
