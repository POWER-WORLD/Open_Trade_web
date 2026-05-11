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

interface AddContentWritingServicesPageProps {
  editPayload?: EditPayload;
}

const contentWritingServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  writingServiceType: z.string().min(1, 'Please select writing service type'),
  contentCategory: z.string().min(1, 'Please select content category'),
  targetIndustry: z.string().min(1, 'Please select target industry'),
  languageProficiency: z.string().min(2, 'Please provide language proficiency'),
  toneStyle: z.string().min(1, 'Please select tone/style'),
  seoOptimizationIncluded: z.string().min(1, 'Please select SEO optimization option'),
  keywordResearchIncluded: z.string().min(1, 'Please select keyword research option'),
  plagiarismReportIncluded: z.string().min(1, 'Please select plagiarism report option'),
  editingProofreadingIncluded: z.string().min(1, 'Please select editing/proofreading option'),
  revisionsIncluded: z.number().int().min(0, 'Revisions included cannot be negative'),
  wordsPerDeliverable: z.number().int().min(100, 'Words per deliverable should be at least 100'),
  turnaroundDays: z.number().int().min(1, 'Turnaround should be at least 1 day'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  portfolioLink: z.string().min(5, 'Please provide a portfolio link or reference'),
  pricePerWord: z.number().min(0, 'Price per word cannot be negative').optional(),
  pricePerArticle: z.number().min(0, 'Price per article cannot be negative').optional(),
  rushDeliverySurcharge: z.number().min(0, 'Rush delivery surcharge cannot be negative').optional(),
  additionalRevisionFee: z.number().min(0, 'Additional revision fee cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type ContentWritingFormData = z.infer<typeof contentWritingServiceSchema>;

const writingServiceTypeOptions: SelectOption[] = [
  { value: 'blog_writing', label: 'Blog Writing' },
  { value: 'website_copywriting', label: 'Website Copywriting' },
  { value: 'product_description', label: 'Product Description Writing' },
  { value: 'technical_writing', label: 'Technical Writing' },
  { value: 'script_writing', label: 'Script Writing' },
  { value: 'email_newsletter', label: 'Email & Newsletter Writing' }
];

const contentCategoryOptions: SelectOption[] = [
  { value: 'marketing_content', label: 'Marketing Content' },
  { value: 'educational_content', label: 'Educational Content' },
  { value: 'informational_content', label: 'Informational Content' },
  { value: 'sales_content', label: 'Sales Content' },
  { value: 'social_media_content', label: 'Social Media Content' }
];

const targetIndustryOptions: SelectOption[] = [
  { value: 'ecommerce', label: 'E-commerce' },
  { value: 'technology', label: 'Technology' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'finance', label: 'Finance' },
  { value: 'education', label: 'Education' },
  { value: 'general', label: 'General' }
];

const toneStyleOptions: SelectOption[] = [
  { value: 'formal', label: 'Formal' },
  { value: 'conversational', label: 'Conversational' },
  { value: 'persuasive', label: 'Persuasive' },
  { value: 'informative', label: 'Informative' },
  { value: 'storytelling', label: 'Storytelling' }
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

const AddContentWritingServicesPage: FC<AddContentWritingServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<ContentWritingFormData>({
    resolver: zodResolver(contentWritingServiceSchema),
    defaultValues: {
      writingServiceType: '',
      contentCategory: '',
      targetIndustry: 'general',
      toneStyle: 'informative',
      seoOptimizationIncluded: 'yes',
      keywordResearchIncluded: 'yes',
      plagiarismReportIncluded: 'yes',
      editingProofreadingIncluded: 'yes',
      revisionsIncluded: 2,
      wordsPerDeliverable: 1000,
      turnaroundDays: 2,
      responseSlaHours: 8,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: ContentWritingFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'freelancer',
        sellerSubType: 'content_writing',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Content Writing Service Payload:', payload);
      toast.success('Content writing service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add content writing service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Content Writing Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Freelancer • Subcategory: Content Writing
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Content Writing Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Writing Service Type *" options={writingServiceTypeOptions} {...register('writingServiceType')} error={errors.writingServiceType?.message} />
          <FormSelect label="Content Category *" options={contentCategoryOptions} {...register('contentCategory')} error={errors.contentCategory?.message} />
          <FormSelect label="Target Industry *" options={targetIndustryOptions} {...register('targetIndustry')} error={errors.targetIndustry?.message} />
          <FormInput label="Language Proficiency *" placeholder="e.g. English (Fluent), Hindi" {...register('languageProficiency')} error={errors.languageProficiency?.message} />
          <FormSelect label="Tone / Style *" options={toneStyleOptions} {...register('toneStyle')} error={errors.toneStyle?.message} />
          <FormSelect label="SEO Optimization Included *" options={yesNoOptions} {...register('seoOptimizationIncluded')} error={errors.seoOptimizationIncluded?.message} />
          <FormSelect label="Keyword Research Included *" options={yesNoOptions} {...register('keywordResearchIncluded')} error={errors.keywordResearchIncluded?.message} />
          <FormSelect label="Plagiarism Report Included *" options={yesNoOptions} {...register('plagiarismReportIncluded')} error={errors.plagiarismReportIncluded?.message} />
          <FormSelect label="Editing & Proofreading Included *" options={yesNoOptions} {...register('editingProofreadingIncluded')} error={errors.editingProofreadingIncluded?.message} />
          <FormInput type="number" label="Revisions Included *" {...register('revisionsIncluded', { valueAsNumber: true })} error={errors.revisionsIncluded?.message} />
          <FormInput type="number" label="Words per Deliverable *" {...register('wordsPerDeliverable', { valueAsNumber: true })} error={errors.wordsPerDeliverable?.message} />
          <FormInput type="number" label="Turnaround (Days) *" {...register('turnaroundDays', { valueAsNumber: true })} error={errors.turnaroundDays?.message} />
          <FormInput type="number" step="1" label="Response SLA (Hours) *" {...register('responseSlaHours', { valueAsNumber: true })} error={errors.responseSlaHours?.message} />
          <FormSelect label="Communication Channel *" options={communicationChannelOptions} {...register('communicationChannel')} error={errors.communicationChannel?.message} />
          <FormInput label="Portfolio Link / Reference *" placeholder="e.g. portfolio website or sample doc link" {...register('portfolioLink')} error={errors.portfolioLink?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe writing workflow, quality standards, delivery format, and content boundaries..."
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

export default AddContentWritingServicesPage;
