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

interface AddGraphicDesignServicesPageProps {
  editPayload?: EditPayload;
}

const graphicDesignServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  designServiceType: z.string().min(1, 'Please select design service type'),
  designCategory: z.string().min(1, 'Please select design category'),
  targetBusinessType: z.string().min(1, 'Please select target business type'),
  expertiseLevel: z.string().min(1, 'Please select expertise level'),
  yearsOfExperience: z.number().int().min(0, 'Experience cannot be negative'),
  preferredDesignTools: z.string().min(2, 'Please provide preferred design tools'),
  brandGuidelinesSupport: z.string().min(1, 'Please select brand guideline support option'),
  sourceFileIncluded: z.string().min(1, 'Please select source file option'),
  printReadyFilesIncluded: z.string().min(1, 'Please select print-ready file option'),
  socialMediaKitIncluded: z.string().min(1, 'Please select social media kit option'),
  customIllustrationIncluded: z.string().min(1, 'Please select custom illustration option'),
  revisionsIncluded: z.number().int().min(0, 'Revisions included cannot be negative'),
  turnaroundDays: z.number().int().min(1, 'Turnaround should be at least 1 day'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  designPackagePrice: z.number().min(0, 'Design package price cannot be negative').optional(),
  hourlyRate: z.number().min(0, 'Hourly rate cannot be negative').optional(),
  additionalRevisionFee: z.number().min(0, 'Additional revision fee cannot be negative').optional(),
  rushDeliverySurcharge: z.number().min(0, 'Rush delivery surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type GraphicDesignFormData = z.infer<typeof graphicDesignServiceSchema>;

const designServiceTypeOptions: SelectOption[] = [
  { value: 'branding', label: 'Branding Design' },
  { value: 'social_media_design', label: 'Social Media Design' },
  { value: 'marketing_collateral', label: 'Marketing Collateral Design' },
  { value: 'ui_ux_design', label: 'UI/UX Design' },
  { value: 'packaging_design', label: 'Packaging Design' },
  { value: 'presentation_design', label: 'Presentation Design' }
];

const designCategoryOptions: SelectOption[] = [
  { value: 'logo_identity', label: 'Logo & Identity' },
  { value: 'banner_creatives', label: 'Banner Creatives' },
  { value: 'brochure_flyer', label: 'Brochure/Flyer' },
  { value: 'ads_creatives', label: 'Ads Creatives' },
  { value: 'website_graphics', label: 'Website Graphics' },
  { value: 'product_packaging', label: 'Product Packaging' }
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

const AddGraphicDesignServicesPage: FC<AddGraphicDesignServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<GraphicDesignFormData>({
    resolver: zodResolver(graphicDesignServiceSchema),
    defaultValues: {
      designServiceType: '',
      designCategory: '',
      targetBusinessType: 'startup',
      expertiseLevel: 'mid_level',
      yearsOfExperience: 0,
      brandGuidelinesSupport: 'yes',
      sourceFileIncluded: 'yes',
      printReadyFilesIncluded: 'yes',
      socialMediaKitIncluded: 'no',
      customIllustrationIncluded: 'no',
      revisionsIncluded: 2,
      turnaroundDays: 3,
      responseSlaHours: 8,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: GraphicDesignFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'freelancer',
        sellerSubType: 'graphic_design',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Graphic Design Service Payload:', payload);
      toast.success('Graphic design service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add graphic design service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Graphic Design Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Freelancer • Subcategory: Graphic Design
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Graphic Design Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Design Service Type *" options={designServiceTypeOptions} {...register('designServiceType')} error={errors.designServiceType?.message} />
          <FormSelect label="Design Category *" options={designCategoryOptions} {...register('designCategory')} error={errors.designCategory?.message} />
          <FormSelect label="Target Business Type *" options={targetBusinessTypeOptions} {...register('targetBusinessType')} error={errors.targetBusinessType?.message} />
          <FormSelect label="Expertise Level *" options={expertiseLevelOptions} {...register('expertiseLevel')} error={errors.expertiseLevel?.message} />
          <FormInput type="number" label="Years of Experience *" {...register('yearsOfExperience', { valueAsNumber: true })} error={errors.yearsOfExperience?.message} />
          <FormInput label="Preferred Design Tools *" placeholder="e.g. Photoshop, Illustrator, Figma" {...register('preferredDesignTools')} error={errors.preferredDesignTools?.message} />
          <FormSelect label="Brand Guidelines Support *" options={yesNoOptions} {...register('brandGuidelinesSupport')} error={errors.brandGuidelinesSupport?.message} />
          <FormSelect label="Source File Included *" options={yesNoOptions} {...register('sourceFileIncluded')} error={errors.sourceFileIncluded?.message} />
          <FormSelect label="Print-ready Files Included *" options={yesNoOptions} {...register('printReadyFilesIncluded')} error={errors.printReadyFilesIncluded?.message} />
          <FormSelect label="Social Media Kit Included *" options={yesNoOptions} {...register('socialMediaKitIncluded')} error={errors.socialMediaKitIncluded?.message} />
          <FormSelect label="Custom Illustration Included *" options={yesNoOptions} {...register('customIllustrationIncluded')} error={errors.customIllustrationIncluded?.message} />
          <FormInput type="number" label="Revisions Included *" {...register('revisionsIncluded', { valueAsNumber: true })} error={errors.revisionsIncluded?.message} />
          <FormInput type="number" label="Turnaround (Days) *" {...register('turnaroundDays', { valueAsNumber: true })} error={errors.turnaroundDays?.message} />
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
          placeholder="Describe design workflow, file delivery formats, revision process, and usage rights..."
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

export default AddGraphicDesignServicesPage;
