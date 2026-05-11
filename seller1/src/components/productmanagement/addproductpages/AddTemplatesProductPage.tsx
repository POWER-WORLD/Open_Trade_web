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

const templatesProductSchema = z.object({
  templateTitle: z.string().min(3, 'Template title must be at least 3 characters'),
  templateCategory: z.string().min(1, 'Please select template category'),
  assetType: z.string().min(1, 'Please select asset type'),
  designStyle: z.string().min(2, 'Design style is required'),
  supportedSoftware: z.string().min(2, 'Supported software is required'),
  softwareVersion: z.string().min(1, 'Software version is required'),
  fileFormat: z.string().min(1, 'Please select file format'),
  layerOrganization: z.string().min(1, 'Please select layer organization'),
  editableElements: z.string().min(1, 'Please select editable elements option'),
  colorVariantsCount: z.number().int().min(0, 'Color variants cannot be negative'),
  pageOrArtboardCount: z.number().int().min(1, 'At least one page/artboard is required'),
  includesMockups: z.string().min(1, 'Please select includes mockups option'),
  includesFontLinks: z.string().min(1, 'Please select includes font links option'),
  includesDocumentation: z.string().min(1, 'Please select includes documentation option'),
  licenseType: z.string().min(1, 'Please select license type'),
  resellAllowed: z.string().min(1, 'Please select resell permission'),
  supportLevel: z.string().min(1, 'Please select support level'),
  updateFrequency: z.string().min(1, 'Please select update frequency'),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  productionCost: z.number().min(0, 'Production cost cannot be negative').optional(),
  sellingPrice: z.number().min(0.01, 'Selling price must be greater than 0').optional(),
  extendedLicensePrice: z.number().min(0.01, 'Extended license price must be greater than 0').optional(),
  availableDownloads: z.number().int().min(0, 'Available downloads cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddTemplatesProductPageProps {
  editPayload?: any;
}

const templateCategoryOptions = [
  { value: 'social_media', label: 'Social Media Templates' },
  { value: 'presentation', label: 'Presentation Templates' },
  { value: 'website_ui', label: 'Website & UI Templates' },
  { value: 'print_design', label: 'Print Design Templates' },
  { value: 'brand_identity', label: 'Brand Identity Kits' },
  { value: 'marketing_materials', label: 'Marketing Materials' }
];

const assetTypeOptions = [
  { value: 'single_template', label: 'Single Template' },
  { value: 'template_pack', label: 'Template Pack' },
  { value: 'design_system', label: 'Design System' },
  { value: 'brand_kit_bundle', label: 'Brand Kit Bundle' }
];

const fileFormatOptions = [
  { value: 'psd', label: 'PSD' },
  { value: 'ai', label: 'AI' },
  { value: 'fig', label: 'Figma' },
  { value: 'xd', label: 'Adobe XD' },
  { value: 'canva', label: 'Canva' },
  { value: 'mixed_zip', label: 'Mixed ZIP Package' }
];

const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const layerOrganizationOptions = [
  { value: 'well_organized', label: 'Well Organized' },
  { value: 'partially_organized', label: 'Partially Organized' },
  { value: 'flat_layers', label: 'Flat Layers' }
];

const licenseTypeOptions = [
  { value: 'personal_use', label: 'Personal Use' },
  { value: 'commercial_standard', label: 'Commercial Standard' },
  { value: 'commercial_extended', label: 'Commercial Extended' },
  { value: 'enterprise', label: 'Enterprise' }
];

const supportLevelOptions = [
  { value: 'none', label: 'No Support' },
  { value: 'email_support', label: 'Email Support' },
  { value: 'priority_support', label: 'Priority Support' },
  { value: 'setup_assistance', label: 'Setup Assistance' }
];

const updateFrequencyOptions = [
  { value: 'no_updates', label: 'No Updates' },
  { value: 'occasional', label: 'Occasional Updates' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' }
];

const taxClassOptions = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'zero_rated_export', label: 'Zero Rated Export' }
];

const AddTemplatesProductPage: React.FC<AddTemplatesProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(templatesProductSchema),
    defaultValues: {
      templateCategory: '',
      assetType: '',
      fileFormat: '',
      layerOrganization: '',
      editableElements: 'yes',
      colorVariantsCount: 0,
      pageOrArtboardCount: 1,
      includesMockups: 'no',
      includesFontLinks: 'yes',
      includesDocumentation: 'yes',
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
        sellerSubType: 'templates',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Templates Payload:', payload);
      toast.success('Template product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add template product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Templates & Design Asset Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Digital Product • Subcategory: Templates & Design Assets
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Template Product'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Template Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Template Title *" {...register('templateTitle')} error={errors.templateTitle?.message} />
          <FormSelect label="Template Category *" options={templateCategoryOptions} {...register('templateCategory')} error={errors.templateCategory?.message} />
          <FormSelect label="Asset Type *" options={assetTypeOptions} {...register('assetType')} error={errors.assetType?.message} />
          <FormInput label="Design Style *" placeholder="e.g. Minimal, Corporate, Modern" {...register('designStyle')} error={errors.designStyle?.message} />
          <FormInput label="Supported Software *" placeholder="e.g. Figma, Photoshop" {...register('supportedSoftware')} error={errors.supportedSoftware?.message} />
          <FormInput label="Software Version *" placeholder="e.g. Figma latest, PS 2022+" {...register('softwareVersion')} error={errors.softwareVersion?.message} />
          <FormSelect label="File Format *" options={fileFormatOptions} {...register('fileFormat')} error={errors.fileFormat?.message} />
          <FormSelect label="Layer Organization *" options={layerOrganizationOptions} {...register('layerOrganization')} error={errors.layerOrganization?.message} />
          <FormSelect label="Editable Elements *" options={yesNoOptions} {...register('editableElements')} error={errors.editableElements?.message} />
          <FormInput type="number" label="Color Variants" {...register('colorVariantsCount', { valueAsNumber: true })} error={errors.colorVariantsCount?.message} />
          <FormInput type="number" label="Pages / Artboards" {...register('pageOrArtboardCount', { valueAsNumber: true })} error={errors.pageOrArtboardCount?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Deliverables, License & Support</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormSelect label="Includes Mockups *" options={yesNoOptions} {...register('includesMockups')} error={errors.includesMockups?.message} />
          <FormSelect label="Includes Font Links *" options={yesNoOptions} {...register('includesFontLinks')} error={errors.includesFontLinks?.message} />
          <FormSelect label="Includes Documentation *" options={yesNoOptions} {...register('includesDocumentation')} error={errors.includesDocumentation?.message} />
          <FormSelect label="License Type *" options={licenseTypeOptions} {...register('licenseType')} error={errors.licenseType?.message} />
          <FormSelect label="Resell Allowed *" options={yesNoOptions} {...register('resellAllowed')} error={errors.resellAllowed?.message} />
          <FormSelect label="Support Level *" options={supportLevelOptions} {...register('supportLevel')} error={errors.supportLevel?.message} />
          <FormSelect label="Update Frequency *" options={updateFrequencyOptions} {...register('updateFrequency')} error={errors.updateFrequency?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Add complete template details: intended use cases, included files, customization boundaries, software requirements, license terms, and support/update expectations..."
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

export default AddTemplatesProductPage;
