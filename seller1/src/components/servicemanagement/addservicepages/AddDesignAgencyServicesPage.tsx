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

interface AddDesignAgencyServicesPageProps {
  editPayload?: EditPayload;
}

const designAgencyServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  agencyModel: z.string().min(1, 'Please select agency model'),
  primaryDesignFocus: z.string().min(1, 'Please select primary design focus'),
  secondaryDesignFocus: z.string().min(1, 'Please select secondary design focus'),
  serviceRegion: z.string().min(1, 'Please select service region'),
  targetClientType: z.string().min(1, 'Please select target client type'),
  teamSize: z.number().int().min(1, 'Team size must be at least 1'),
  yearsInOperation: z.number().int().min(0, 'Years in operation cannot be negative'),
  brandIdentityIncluded: z.string().min(1, 'Please select brand identity option'),
  uiuxDesignIncluded: z.string().min(1, 'Please select UI/UX design option'),
  printDesignIncluded: z.string().min(1, 'Please select print design option'),
  socialCreativesIncluded: z.string().min(1, 'Please select social creatives option'),
  motionDesignIncluded: z.string().min(1, 'Please select motion design option'),
  designSystemIncluded: z.string().min(1, 'Please select design system option'),
  revisionPolicy: z.string().min(1, 'Please select revision policy'),
  deliveryFormat: z.string().min(1, 'Please select delivery format'),
  averageTurnaroundDays: z.number().int().min(1, 'Turnaround must be at least 1 day'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  monthlyRetainerFee: z.number().min(0, 'Monthly retainer fee cannot be negative').optional(),
  projectBaseFee: z.number().min(0, 'Project base fee cannot be negative').optional(),
  rushDesignSurcharge: z.number().min(0, 'Rush design surcharge cannot be negative').optional(),
  sourceFileHandoverFee: z.number().min(0, 'Source file handover fee cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type DesignAgencyFormData = z.infer<typeof designAgencyServiceSchema>;

const agencyModelOptions: SelectOption[] = [
  { value: 'full_service', label: 'Full-Service Design Agency' },
  { value: 'branding_studio', label: 'Branding Studio' },
  { value: 'uiux_studio', label: 'UI/UX Studio' },
  { value: 'creative_boutique', label: 'Creative Boutique' },
  { value: 'production_design_house', label: 'Production Design House' }
];

const designFocusOptions: SelectOption[] = [
  { value: 'branding_identity', label: 'Branding & Identity' },
  { value: 'ui_ux', label: 'UI/UX Design' },
  { value: 'marketing_creatives', label: 'Marketing Creatives' },
  { value: 'packaging_design', label: 'Packaging Design' },
  { value: 'print_collateral', label: 'Print Collateral' },
  { value: 'motion_graphics', label: 'Motion Graphics' }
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

const revisionPolicyOptions: SelectOption[] = [
  { value: '1_round', label: '1 Revision Round' },
  { value: '2_rounds', label: '2 Revision Rounds' },
  { value: '3_rounds', label: '3 Revision Rounds' },
  { value: 'unlimited_fair_use', label: 'Unlimited (Fair Use)' }
];

const deliveryFormatOptions: SelectOption[] = [
  { value: 'source_and_export', label: 'Source + Export Files' },
  { value: 'export_only', label: 'Export Files Only' },
  { value: 'cloud_link_assets', label: 'Cloud Link Assets' },
  { value: 'mixed', label: 'Mixed Delivery' }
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

const AddDesignAgencyServicesPage: FC<AddDesignAgencyServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<DesignAgencyFormData>({
    resolver: zodResolver(designAgencyServiceSchema),
    defaultValues: {
      agencyModel: '',
      primaryDesignFocus: '',
      secondaryDesignFocus: '',
      serviceRegion: 'national',
      targetClientType: 'smb',
      teamSize: 5,
      yearsInOperation: 0,
      brandIdentityIncluded: 'yes',
      uiuxDesignIncluded: 'yes',
      printDesignIncluded: 'no',
      socialCreativesIncluded: 'yes',
      motionDesignIncluded: 'no',
      designSystemIncluded: 'no',
      revisionPolicy: '2_rounds',
      deliveryFormat: 'source_and_export',
      averageTurnaroundDays: 5,
      responseSlaHours: 8,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: DesignAgencyFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'agency',
        sellerSubType: 'design',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Design Agency Service Payload:', payload);
      toast.success('Design agency service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add design agency service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Design Agency Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Agency • Subcategory: Design
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Design Agency Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Agency Model *" options={agencyModelOptions} {...register('agencyModel')} error={errors.agencyModel?.message} />
          <FormSelect label="Primary Design Focus *" options={designFocusOptions} {...register('primaryDesignFocus')} error={errors.primaryDesignFocus?.message} />
          <FormSelect label="Secondary Design Focus *" options={designFocusOptions} {...register('secondaryDesignFocus')} error={errors.secondaryDesignFocus?.message} />
          <FormSelect label="Service Region *" options={serviceRegionOptions} {...register('serviceRegion')} error={errors.serviceRegion?.message} />
          <FormSelect label="Target Client Type *" options={targetClientTypeOptions} {...register('targetClientType')} error={errors.targetClientType?.message} />
          <FormInput type="number" label="Team Size *" {...register('teamSize', { valueAsNumber: true })} error={errors.teamSize?.message} />
          <FormInput type="number" label="Years in Operation *" {...register('yearsInOperation', { valueAsNumber: true })} error={errors.yearsInOperation?.message} />
          <FormSelect label="Brand Identity Included *" options={yesNoOptions} {...register('brandIdentityIncluded')} error={errors.brandIdentityIncluded?.message} />
          <FormSelect label="UI/UX Design Included *" options={yesNoOptions} {...register('uiuxDesignIncluded')} error={errors.uiuxDesignIncluded?.message} />
          <FormSelect label="Print Design Included *" options={yesNoOptions} {...register('printDesignIncluded')} error={errors.printDesignIncluded?.message} />
          <FormSelect label="Social Creatives Included *" options={yesNoOptions} {...register('socialCreativesIncluded')} error={errors.socialCreativesIncluded?.message} />
          <FormSelect label="Motion Design Included *" options={yesNoOptions} {...register('motionDesignIncluded')} error={errors.motionDesignIncluded?.message} />
          <FormSelect label="Design System Included *" options={yesNoOptions} {...register('designSystemIncluded')} error={errors.designSystemIncluded?.message} />
          <FormSelect label="Revision Policy *" options={revisionPolicyOptions} {...register('revisionPolicy')} error={errors.revisionPolicy?.message} />
          <FormSelect label="Delivery Format *" options={deliveryFormatOptions} {...register('deliveryFormat')} error={errors.deliveryFormat?.message} />
          <FormInput type="number" label="Average Turnaround (Days) *" {...register('averageTurnaroundDays', { valueAsNumber: true })} error={errors.averageTurnaroundDays?.message} />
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
          placeholder="Describe design process, portfolio highlights, client testimonials, and design philosophy..."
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

export default AddDesignAgencyServicesPage;
