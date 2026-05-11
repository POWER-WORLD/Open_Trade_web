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

interface AddLegalServicesPageProps {
  editPayload?: EditPayload;
}

const legalServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  legalPracticeArea: z.string().min(1, 'Please select legal practice area'),
  clientType: z.string().min(1, 'Please select client type'),
  serviceMode: z.string().min(1, 'Please select service mode'),
  consultationFormat: z.string().min(1, 'Please select consultation format'),
  yearsOfExperience: z.number().int().min(0, 'Experience cannot be negative'),
  barRegistrationNumber: z.string().min(5, 'Bar registration number is required'),
  jurisdictionCoverage: z.string().min(2, 'Please enter jurisdiction coverage'),
  documentDraftingIncluded: z.string().min(1, 'Please select document drafting option'),
  courtRepresentationAvailable: z.string().min(1, 'Please select court representation option'),
  contractReviewIncluded: z.string().min(1, 'Please select contract review option'),
  complianceAdvisoryIncluded: z.string().min(1, 'Please select compliance advisory option'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  turnaroundDays: z.number().int().min(1, 'Turnaround should be at least 1 day'),
  confidentialityAgreement: z.string().min(1, 'Please select confidentiality/NDA option'),
  consultationFee: z.number().min(0, 'Consultation fee cannot be negative').optional(),
  retainerFee: z.number().min(0, 'Retainer fee cannot be negative').optional(),
  documentDraftingFee: z.number().min(0, 'Document drafting fee cannot be negative').optional(),
  courtAppearanceFee: z.number().min(0, 'Court appearance fee cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type LegalFormData = z.infer<typeof legalServiceSchema>;

const legalPracticeAreaOptions: SelectOption[] = [
  { value: 'corporate_law', label: 'Corporate Law' },
  { value: 'civil_litigation', label: 'Civil Litigation' },
  { value: 'criminal_law', label: 'Criminal Law' },
  { value: 'family_law', label: 'Family Law' },
  { value: 'intellectual_property', label: 'Intellectual Property' },
  { value: 'tax_compliance', label: 'Tax & Compliance Law' }
];

const clientTypeOptions: SelectOption[] = [
  { value: 'individual', label: 'Individual' },
  { value: 'startup', label: 'Startup' },
  { value: 'sme', label: 'SME' },
  { value: 'enterprise', label: 'Enterprise' }
];

const serviceModeOptions: SelectOption[] = [
  { value: 'online_only', label: 'Online Only' },
  { value: 'offline_only', label: 'Offline Only' },
  { value: 'hybrid', label: 'Hybrid (Online + Offline)' }
];

const consultationFormatOptions: SelectOption[] = [
  { value: 'video_call', label: 'Video Call' },
  { value: 'phone_call', label: 'Phone Call' },
  { value: 'in_person', label: 'In-person Meeting' },
  { value: 'mixed', label: 'Mixed Formats' }
];

const yesNoOptions: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const taxClassOptions: SelectOption[] = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

const AddLegalServicesPage: FC<AddLegalServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<LegalFormData>({
    resolver: zodResolver(legalServiceSchema),
    defaultValues: {
      legalPracticeArea: '',
      clientType: 'individual',
      serviceMode: 'hybrid',
      consultationFormat: 'mixed',
      yearsOfExperience: 0,
      documentDraftingIncluded: 'yes',
      courtRepresentationAvailable: 'no',
      contractReviewIncluded: 'yes',
      complianceAdvisoryIncluded: 'yes',
      responseSlaHours: 24,
      turnaroundDays: 3,
      confidentialityAgreement: 'yes',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: LegalFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'professional_service',
        sellerSubType: 'legal',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Legal Service Payload:', payload);
      toast.success('Legal service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add legal service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Legal Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Licensed Professional Service • Subcategory: Legal Services
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Legal Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Professional Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Legal Practice Area *" options={legalPracticeAreaOptions} {...register('legalPracticeArea')} error={errors.legalPracticeArea?.message} />
          <FormSelect label="Client Type *" options={clientTypeOptions} {...register('clientType')} error={errors.clientType?.message} />
          <FormSelect label="Service Mode *" options={serviceModeOptions} {...register('serviceMode')} error={errors.serviceMode?.message} />
          <FormSelect label="Consultation Format *" options={consultationFormatOptions} {...register('consultationFormat')} error={errors.consultationFormat?.message} />
          <FormInput type="number" label="Years of Experience *" {...register('yearsOfExperience', { valueAsNumber: true })} error={errors.yearsOfExperience?.message} />
          <FormInput label="Bar Registration Number *" {...register('barRegistrationNumber')} error={errors.barRegistrationNumber?.message} />
          <FormInput label="Jurisdiction Coverage *" placeholder="e.g. Gujarat High Court, District Courts" {...register('jurisdictionCoverage')} error={errors.jurisdictionCoverage?.message} />
          <FormSelect label="Document Drafting Included *" options={yesNoOptions} {...register('documentDraftingIncluded')} error={errors.documentDraftingIncluded?.message} />
          <FormSelect label="Court Representation Available *" options={yesNoOptions} {...register('courtRepresentationAvailable')} error={errors.courtRepresentationAvailable?.message} />
          <FormSelect label="Contract Review Included *" options={yesNoOptions} {...register('contractReviewIncluded')} error={errors.contractReviewIncluded?.message} />
          <FormSelect label="Compliance Advisory Included *" options={yesNoOptions} {...register('complianceAdvisoryIncluded')} error={errors.complianceAdvisoryIncluded?.message} />
          <FormInput type="number" step="1" label="Response SLA (Hours) *" {...register('responseSlaHours', { valueAsNumber: true })} error={errors.responseSlaHours?.message} />
          <FormInput type="number" label="Turnaround (Days) *" {...register('turnaroundDays', { valueAsNumber: true })} error={errors.turnaroundDays?.message} />
          <FormSelect label="Confidentiality / NDA *" options={yesNoOptions} {...register('confidentialityAgreement')} error={errors.confidentialityAgreement?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe legal scope, engagement boundaries, response commitments, and exclusions..."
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

export default AddLegalServicesPage;
