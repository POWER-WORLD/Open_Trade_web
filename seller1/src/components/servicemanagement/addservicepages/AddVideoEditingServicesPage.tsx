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

interface AddVideoEditingServicesPageProps {
  editPayload?: EditPayload;
}

// Zod schema
const videoEditingServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  editingServiceType: z.string().min(1, 'Please select editing service type'),
  videoCategory: z.string().min(1, 'Please select video category'),
  targetPlatform: z.string().min(1, 'Please select target platform'),
  targetAudienceType: z.string().min(1, 'Please select target audience type'),
  expertiseLevel: z.string().min(1, 'Please select expertise level'),
  yearsOfExperience: z.number().int().min(0, 'Experience cannot be negative'),
  preferredEditingTools: z.string().min(2, 'Please provide preferred editing tools'),
  motionGraphicsIncluded: z.string().min(1, 'Please select motion graphics option'),
  colorGradingIncluded: z.string().min(1, 'Please select color grading option'),
  subtitleCaptionIncluded: z.string().min(1, 'Please select subtitle/caption option'),
  soundDesignIncluded: z.string().min(1, 'Please select sound design option'),
  stockFootageSupport: z.string().min(1, 'Please select stock footage support option'),
  thumbnailDesignIncluded: z.string().min(1, 'Please select thumbnail design option'),
  revisionsIncluded: z.number().int().min(0, 'Revisions included cannot be negative'),
  rawFootageDurationMinutes: z.number().int().min(1, 'Raw footage duration should be at least 1 minute'),
  finalVideoDurationMinutes: z.number().int().min(1, 'Final video duration should be at least 1 minute'),
  turnaroundDays: z.number().int().min(1, 'Turnaround should be at least 1 day'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  pricePerMinuteEdited: z.number().min(0, 'Price per edited minute cannot be negative').optional(),
  packagePrice: z.number().min(0, 'Package price cannot be negative').optional(),
  rushDeliverySurcharge: z.number().min(0, 'Rush delivery surcharge cannot be negative').optional(),
  additionalRevisionFee: z.number().min(0, 'Additional revision fee cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type VideoEditingFormData = z.infer<typeof videoEditingServiceSchema>;

// Options
const editingServiceTypeOptions: SelectOption[] = [
  { value: 'short_form_editing', label: 'Short-form Video Editing' },
  { value: 'long_form_editing', label: 'Long-form Video Editing' },
  { value: 'ads_promotional_editing', label: 'Ads & Promotional Editing' },
  { value: 'corporate_editing', label: 'Corporate Video Editing' },
  { value: 'youtube_editing', label: 'YouTube Video Editing' },
  { value: 'reels_shorts_editing', label: 'Reels / Shorts Editing' }
];

const videoCategoryOptions: SelectOption[] = [
  { value: 'educational', label: 'Educational' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'social_media', label: 'Social Media Content' },
  { value: 'documentary', label: 'Documentary' },
  { value: 'podcast', label: 'Podcast' },
  { value: 'vlog', label: 'Vlog' }
];

const targetPlatformOptions: SelectOption[] = [
  { value: 'youtube', label: 'YouTube' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'multi_platform', label: 'Multi-platform' }
];

const targetAudienceTypeOptions: SelectOption[] = [
  { value: 'individual', label: 'Individual Creators' },
  { value: 'startup', label: 'Startups' },
  { value: 'sme', label: 'SME Businesses' },
  { value: 'enterprise', label: 'Enterprise Teams' }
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
const AddVideoEditingServicesPage: FC<AddVideoEditingServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<VideoEditingFormData>({
    resolver: zodResolver(videoEditingServiceSchema),
    defaultValues: {
      editingServiceType: '',
      videoCategory: '',
      targetPlatform: 'multi_platform',
      targetAudienceType: 'startup',
      expertiseLevel: 'mid_level',
      yearsOfExperience: 0,
      motionGraphicsIncluded: 'yes',
      colorGradingIncluded: 'yes',
      subtitleCaptionIncluded: 'yes',
      soundDesignIncluded: 'yes',
      stockFootageSupport: 'no',
      thumbnailDesignIncluded: 'no',
      revisionsIncluded: 2,
      rawFootageDurationMinutes: 20,
      finalVideoDurationMinutes: 5,
      turnaroundDays: 3,
      responseSlaHours: 8,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: VideoEditingFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'freelancer',
        sellerSubType: 'video_editing',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Video Editing Service Payload:', payload);
      toast.success('Video editing service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add video editing service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Video Editing Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Freelancer • Subcategory: Video Editing
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Video Editing Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Editing Service Type *" options={editingServiceTypeOptions} {...register('editingServiceType')} error={errors.editingServiceType?.message} />
          <FormSelect label="Video Category *" options={videoCategoryOptions} {...register('videoCategory')} error={errors.videoCategory?.message} />
          <FormSelect label="Target Platform *" options={targetPlatformOptions} {...register('targetPlatform')} error={errors.targetPlatform?.message} />
          <FormSelect label="Target Audience Type *" options={targetAudienceTypeOptions} {...register('targetAudienceType')} error={errors.targetAudienceType?.message} />
          <FormSelect label="Expertise Level *" options={expertiseLevelOptions} {...register('expertiseLevel')} error={errors.expertiseLevel?.message} />
          <FormInput type="number" label="Years of Experience *" {...register('yearsOfExperience', { valueAsNumber: true })} error={errors.yearsOfExperience?.message} />
          <FormInput label="Preferred Editing Tools *" placeholder="e.g. Premiere Pro, After Effects, DaVinci Resolve" {...register('preferredEditingTools')} error={errors.preferredEditingTools?.message} />
          <FormSelect label="Motion Graphics Included *" options={yesNoOptions} {...register('motionGraphicsIncluded')} error={errors.motionGraphicsIncluded?.message} />
          <FormSelect label="Color Grading Included *" options={yesNoOptions} {...register('colorGradingIncluded')} error={errors.colorGradingIncluded?.message} />
          <FormSelect label="Subtitles/Captions Included *" options={yesNoOptions} {...register('subtitleCaptionIncluded')} error={errors.subtitleCaptionIncluded?.message} />
          <FormSelect label="Sound Design Included *" options={yesNoOptions} {...register('soundDesignIncluded')} error={errors.soundDesignIncluded?.message} />
          <FormSelect label="Stock Footage Support *" options={yesNoOptions} {...register('stockFootageSupport')} error={errors.stockFootageSupport?.message} />
          <FormSelect label="Thumbnail Design Included *" options={yesNoOptions} {...register('thumbnailDesignIncluded')} error={errors.thumbnailDesignIncluded?.message} />
          <FormInput type="number" label="Revisions Included *" {...register('revisionsIncluded', { valueAsNumber: true })} error={errors.revisionsIncluded?.message} />
          <FormInput type="number" label="Raw Footage Duration (Minutes) *" {...register('rawFootageDurationMinutes', { valueAsNumber: true })} error={errors.rawFootageDurationMinutes?.message} />
          <FormInput type="number" label="Final Video Duration (Minutes) *" {...register('finalVideoDurationMinutes', { valueAsNumber: true })} error={errors.finalVideoDurationMinutes?.message} />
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
          placeholder="Describe editing workflow, delivery format, quality standards, and licensing boundaries..."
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

export default AddVideoEditingServicesPage;
