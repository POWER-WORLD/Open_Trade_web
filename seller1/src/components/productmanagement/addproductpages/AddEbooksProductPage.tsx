'use client';

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { ProductImagesField } from '@/components/ui/product-images-field';
import { useProductImages } from '@/hooks/useProductImages';

const { useForm } = require('react-hook-form');

const ButtonAny: any = Button as any;
const RichTextEditorAny: any = RichTextEditor as any;

const ebooksProductSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  subtitle: z.string().min(2, 'Subtitle is required'),
  authorName: z.string().min(2, 'Author name is required'),
  coAuthorName: z.string().optional(),
  contentCategory: z.string().min(1, 'Please select content category'),
  genre: z.string().min(2, 'Genre is required'),
  language: z.string().min(2, 'Language is required'),
  edition: z.string().min(1, 'Edition is required'),
  publicationYear: z.number().int().min(1900, 'Enter a valid publication year').max(2100, 'Enter a valid publication year'),
  isbn: z.string().min(10, 'ISBN must be at least 10 characters'),
  fileFormat: z.string().min(1, 'Please select file format'),
  pageCount: z.number().int().min(1, 'Page count must be at least 1'),
  fileSizeMb: z.number().min(0.1, 'File size must be at least 0.1 MB'),
  hasInteractiveElements: z.string().min(1, 'Please select interactive elements option'),
  includesWorkbook: z.string().min(1, 'Please select workbook inclusion'),
  readingLevel: z.string().min(1, 'Please select reading level'),
  accessModel: z.string().min(1, 'Please select access model'),
  drmProtection: z.string().min(1, 'Please select DRM setting'),
  downloadLimit: z.number().int().min(0, 'Download limit cannot be negative'),
  validityDays: z.number().int().min(0, 'Validity days cannot be negative'),
  rightsTerritory: z.string().min(2, 'Rights territory is required'),
  copyrightHolder: z.string().min(2, 'Copyright holder is required'),
  licenseType: z.string().min(1, 'Please select license type'),
  resellAllowed: z.string().min(1, 'Please select resell permission'),
  supportLevel: z.string().min(1, 'Please select support level'),
  updateFrequency: z.string().min(1, 'Please select update frequency'),
  complianceRequirement: z.string().min(2, 'Compliance requirement is required'),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  productionCost: z.number().min(0, 'Production cost cannot be negative').optional(),
  sellingPrice: z.number().min(0.01, 'Selling price must be greater than 0').optional(),
  bundlePrice: z.number().min(0.01, 'Bundle price must be greater than 0').optional(),
  availableLicenses: z.number().int().min(0, 'Available licenses cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddEbooksProductPageProps {
  editPayload?: any;
}

const contentCategoryOptions = [
  { value: 'education', label: 'Education' },
  { value: 'business', label: 'Business' },
  { value: 'technology', label: 'Technology' },
  { value: 'self_help', label: 'Self Help' },
  { value: 'health_fitness', label: 'Health & Fitness' },
  { value: 'finance', label: 'Finance' },
  { value: 'storytelling', label: 'Storytelling' }
];

const fileFormatOptions = [
  { value: 'pdf', label: 'PDF' },
  { value: 'epub', label: 'EPUB' },
  { value: 'mobi', label: 'MOBI' },
  { value: 'pdf_epub_bundle', label: 'PDF + EPUB Bundle' }
];

const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const readingLevelOptions = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
  { value: 'all_levels', label: 'All Levels' }
];

const accessModelOptions = [
  { value: 'one_time_purchase', label: 'One-time Purchase' },
  { value: 'subscription_library', label: 'Subscription Library' },
  { value: 'limited_time_access', label: 'Limited-time Access' },
  { value: 'lifetime_access', label: 'Lifetime Access' }
];

const licenseTypeOptions = [
  { value: 'personal_use', label: 'Personal Use' },
  { value: 'educational_license', label: 'Educational License' },
  { value: 'commercial_use', label: 'Commercial Use' },
  { value: 'institutional_license', label: 'Institutional License' }
];

const supportLevelOptions = [
  { value: 'none', label: 'No Support' },
  { value: 'email_support', label: 'Email Support' },
  { value: 'priority_support', label: 'Priority Support' }
];

const updateFrequencyOptions = [
  { value: 'no_updates', label: 'No Updates' },
  { value: 'minor_revisions', label: 'Minor Revisions' },
  { value: 'quarterly_updates', label: 'Quarterly Updates' },
  { value: 'annual_revision', label: 'Annual Revision' }
];

const taxClassOptions = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'zero_rated_export', label: 'Zero Rated Export' }
];

const AddEbooksProductPage: React.FC<AddEbooksProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(ebooksProductSchema),
    defaultValues: {
      contentCategory: '',
      fileFormat: '',
      publicationYear: new Date().getFullYear(),
      pageCount: 1,
      fileSizeMb: 1,
      hasInteractiveElements: 'no',
      includesWorkbook: 'no',
      readingLevel: '',
      accessModel: '',
      drmProtection: 'yes',
      downloadLimit: 3,
      validityDays: 365,
      licenseType: '',
      resellAllowed: 'no',
      supportLevel: '',
      updateFrequency: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'digital_product',
        sellerSubType: 'ebooks',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Ebooks Payload:', payload);
      toast.success('E-book product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add e-book product');
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalid = () => {
    toast.error('Please fill all required fields correctly');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="max-w-7xl mx-auto py-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Add E-books & Guides Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Digital Product • Subcategory: E-books & Guides
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save E-book Product'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Book Metadata</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Title *" {...register('title')} error={errors.title?.message} />
          <FormInput label="Subtitle *" {...register('subtitle')} error={errors.subtitle?.message} />
          <FormInput label="Author Name *" {...register('authorName')} error={errors.authorName?.message} />
          <FormInput label="Co-author Name" {...register('coAuthorName')} error={errors.coAuthorName?.message} />
          <FormSelect label="Content Category *" options={contentCategoryOptions} {...register('contentCategory')} error={errors.contentCategory?.message} />
          <FormInput label="Genre *" {...register('genre')} error={errors.genre?.message} />
          <FormInput label="Language *" {...register('language')} error={errors.language?.message} />
          <FormInput label="Edition *" {...register('edition')} error={errors.edition?.message} />
          <FormInput type="number" label="Publication Year" {...register('publicationYear', { valueAsNumber: true })} error={errors.publicationYear?.message} />
          <FormInput label="ISBN *" {...register('isbn')} error={errors.isbn?.message} />
          <FormSelect label="File Format *" options={fileFormatOptions} {...register('fileFormat')} error={errors.fileFormat?.message} />
          <FormInput type="number" label="Page Count" {...register('pageCount', { valueAsNumber: true })} error={errors.pageCount?.message} />
          <FormInput type="number" step="0.1" label="File Size (MB)" {...register('fileSizeMb', { valueAsNumber: true })} error={errors.fileSizeMb?.message} />
          <FormSelect label="Interactive Elements *" options={yesNoOptions} {...register('hasInteractiveElements')} error={errors.hasInteractiveElements?.message} />
          <FormSelect label="Includes Workbook *" options={yesNoOptions} {...register('includesWorkbook')} error={errors.includesWorkbook?.message} />
          <FormSelect label="Reading Level *" options={readingLevelOptions} {...register('readingLevel')} error={errors.readingLevel?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Access, Rights & Support</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormSelect label="Access Model *" options={accessModelOptions} {...register('accessModel')} error={errors.accessModel?.message} />
          <FormSelect label="DRM Protection *" options={yesNoOptions} {...register('drmProtection')} error={errors.drmProtection?.message} />
          <FormInput type="number" label="Download Limit" {...register('downloadLimit', { valueAsNumber: true })} error={errors.downloadLimit?.message} />
          <FormInput type="number" label="Validity (Days)" {...register('validityDays', { valueAsNumber: true })} error={errors.validityDays?.message} />
          <FormInput label="Rights Territory *" placeholder="e.g. Worldwide, India only" {...register('rightsTerritory')} error={errors.rightsTerritory?.message} />
          <FormInput label="Copyright Holder *" {...register('copyrightHolder')} error={errors.copyrightHolder?.message} />
          <FormSelect label="License Type *" options={licenseTypeOptions} {...register('licenseType')} error={errors.licenseType?.message} />
          <FormSelect label="Resell Allowed *" options={yesNoOptions} {...register('resellAllowed')} error={errors.resellAllowed?.message} />
          <FormSelect label="Support Level *" options={supportLevelOptions} {...register('supportLevel')} error={errors.supportLevel?.message} />
          <FormSelect label="Update Frequency *" options={updateFrequencyOptions} {...register('updateFrequency')} error={errors.updateFrequency?.message} />
          <FormInput label="Compliance Requirement *" placeholder="e.g. copyright notice, disclosure, policy links" {...register('complianceRequirement')} error={errors.complianceRequirement?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Add complete e-book details: target readers, chapter flow, outcomes, rights restrictions, support model, and bundle value proposition..."
        />
        {errors.description && <p className="mt-1.5 text-sm text-red-600">{errors.description.message}</p>}
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Product Images</h2>
        <ProductImagesField value={images} onChange={handleImagesChange} />
      </div>

      {isDirty && (
        <div className="fixed bottom-6 right-6 bg-white border border-yellow-200 shadow-lg rounded-lg p-3">
          <p className="text-sm text-gray-700">You have unsaved changes</p>
        </div>
      )}
    </form>
  );
};

export default AddEbooksProductPage;
