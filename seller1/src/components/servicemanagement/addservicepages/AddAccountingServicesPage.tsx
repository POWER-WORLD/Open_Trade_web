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

interface AddAccountingServicesPageProps {
  editPayload?: EditPayload;
}

const accountingServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  accountingServiceType: z.string().min(1, 'Please select accounting service type'),
  clientType: z.string().min(1, 'Please select client type'),
  serviceMode: z.string().min(1, 'Please select service mode'),
  qualificationType: z.string().min(1, 'Please select qualification type'),
  certificationNumber: z.string().min(4, 'Certification number is required'),
  yearsOfExperience: z.number().int().min(0, 'Experience cannot be negative'),
  industrySpecialization: z.string().min(2, 'Please enter industry specialization'),
  bookkeepingIncluded: z.string().min(1, 'Please select bookkeeping option'),
  taxFilingIncluded: z.string().min(1, 'Please select tax filing option'),
  payrollProcessingIncluded: z.string().min(1, 'Please select payroll processing option'),
  gstVatComplianceIncluded: z.string().min(1, 'Please select GST/VAT compliance option'),
  auditSupportIncluded: z.string().min(1, 'Please select audit support option'),
  monthlyReportingFrequency: z.string().min(1, 'Please select reporting frequency'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  turnaroundDays: z.number().int().min(1, 'Turnaround should be at least 1 day'),
  confidentialityAgreement: z.string().min(1, 'Please select confidentiality/NDA option'),
  oneTimeConsultationFee: z.number().min(0, 'Consultation fee cannot be negative').optional(),
  monthlyRetainerFee: z.number().min(0, 'Monthly retainer fee cannot be negative').optional(),
  taxReturnFilingFee: z.number().min(0, 'Tax return filing fee cannot be negative').optional(),
  auditSupportFee: z.number().min(0, 'Audit support fee cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type AccountingFormData = z.infer<typeof accountingServiceSchema>;

const accountingServiceTypeOptions: SelectOption[] = [
  { value: 'bookkeeping', label: 'Bookkeeping Services' },
  { value: 'tax_planning_filing', label: 'Tax Planning & Filing' },
  { value: 'payroll_management', label: 'Payroll Management' },
  { value: 'financial_reporting', label: 'Financial Reporting' },
  { value: 'audit_preparation', label: 'Audit Preparation' },
  { value: 'cfo_advisory', label: 'Virtual CFO Advisory' }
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

const qualificationTypeOptions: SelectOption[] = [
  { value: 'ca', label: 'Chartered Accountant (CA)' },
  { value: 'cpa', label: 'Certified Public Accountant (CPA)' },
  { value: 'cma', label: 'Cost & Management Accountant (CMA)' },
  { value: 'tax_consultant', label: 'Tax Consultant' }
];

const yesNoOptions: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const reportingFrequencyOptions: SelectOption[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Bi-weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' }
];

const taxClassOptions: SelectOption[] = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

const AddAccountingServicesPage: FC<AddAccountingServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<AccountingFormData>({
    resolver: zodResolver(accountingServiceSchema),
    defaultValues: {
      accountingServiceType: '',
      clientType: 'sme',
      serviceMode: 'hybrid',
      qualificationType: '',
      yearsOfExperience: 0,
      bookkeepingIncluded: 'yes',
      taxFilingIncluded: 'yes',
      payrollProcessingIncluded: 'no',
      gstVatComplianceIncluded: 'yes',
      auditSupportIncluded: 'no',
      monthlyReportingFrequency: 'monthly',
      responseSlaHours: 24,
      turnaroundDays: 3,
      confidentialityAgreement: 'yes',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: AccountingFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'professional_service',
        sellerSubType: 'accounting',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Accounting Service Payload:', payload);
      toast.success('Accounting service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add accounting service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Accounting & Finance Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Licensed Professional Service • Subcategory: Accounting & Finance
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Accounting Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Professional Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Accounting Service Type *" options={accountingServiceTypeOptions} {...register('accountingServiceType')} error={errors.accountingServiceType?.message} />
          <FormSelect label="Client Type *" options={clientTypeOptions} {...register('clientType')} error={errors.clientType?.message} />
          <FormSelect label="Service Mode *" options={serviceModeOptions} {...register('serviceMode')} error={errors.serviceMode?.message} />
          <FormSelect label="Qualification Type *" options={qualificationTypeOptions} {...register('qualificationType')} error={errors.qualificationType?.message} />
          <FormInput label="Certification Number *" {...register('certificationNumber')} error={errors.certificationNumber?.message} />
          <FormInput type="number" label="Years of Experience *" {...register('yearsOfExperience', { valueAsNumber: true })} error={errors.yearsOfExperience?.message} />
          <FormInput label="Industry Specialization *" placeholder="e.g. E-commerce, Manufacturing" {...register('industrySpecialization')} error={errors.industrySpecialization?.message} />
          <FormSelect label="Bookkeeping Included *" options={yesNoOptions} {...register('bookkeepingIncluded')} error={errors.bookkeepingIncluded?.message} />
          <FormSelect label="Tax Filing Included *" options={yesNoOptions} {...register('taxFilingIncluded')} error={errors.taxFilingIncluded?.message} />
          <FormSelect label="Payroll Processing Included *" options={yesNoOptions} {...register('payrollProcessingIncluded')} error={errors.payrollProcessingIncluded?.message} />
          <FormSelect label="GST/VAT Compliance Included *" options={yesNoOptions} {...register('gstVatComplianceIncluded')} error={errors.gstVatComplianceIncluded?.message} />
          <FormSelect label="Audit Support Included *" options={yesNoOptions} {...register('auditSupportIncluded')} error={errors.auditSupportIncluded?.message} />
          <FormSelect label="Reporting Frequency *" options={reportingFrequencyOptions} {...register('monthlyReportingFrequency')} error={errors.monthlyReportingFrequency?.message} />
          <FormInput type="number" label="Response SLA (Hours) *" {...register('responseSlaHours', { valueAsNumber: true })} error={errors.responseSlaHours?.message} />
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
          placeholder="Describe service scope, reporting standards, compliance commitments, and exclusions..."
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

export default AddAccountingServicesPage;
