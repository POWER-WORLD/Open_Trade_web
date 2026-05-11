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

interface AddFinancialConsultingServicesPageProps {
  editPayload?: EditPayload;
}

const financialConsultingServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  consultingModel: z.string().min(1, 'Please select consulting model'),
  primaryConsultingArea: z.string().min(1, 'Please select primary consulting area'),
  secondaryConsultingArea: z.string().min(1, 'Please select secondary consulting area'),
  serviceRegion: z.string().min(1, 'Please select service region'),
  targetClientType: z.string().min(1, 'Please select target client type'),
  consultantTeamSize: z.number().int().min(1, 'Consultant team size must be at least 1'),
  yearsInOperation: z.number().int().min(0, 'Years in operation cannot be negative'),
  financialAuditIncluded: z.string().min(1, 'Please select financial audit option'),
  budgetingPlanningIncluded: z.string().min(1, 'Please select budgeting & planning option'),
  cashflowManagementIncluded: z.string().min(1, 'Please select cashflow management option'),
  financialModelingIncluded: z.string().min(1, 'Please select financial modeling option'),
  taxPlanningIncluded: z.string().min(1, 'Please select tax planning option'),
  complianceReviewIncluded: z.string().min(1, 'Please select compliance review option'),
  boardReportingIncluded: z.string().min(1, 'Please select board reporting option'),
  averageEngagementWeeks: z.number().int().min(1, 'Engagement duration must be at least 1 week'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  communicationChannel: z.string().min(1, 'Please select communication channel'),
  monthlyRetainerFee: z.number().min(0, 'Monthly retainer fee cannot be negative').optional(),
  financialDiagnosticFee: z.number().min(0, 'Financial diagnostic fee cannot be negative').optional(),
  implementationPhaseFee: z.number().min(0, 'Implementation phase fee cannot be negative').optional(),
  rushDeliverySurcharge: z.number().min(0, 'Rush delivery surcharge cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type FinancialConsultingFormData = z.infer<typeof financialConsultingServiceSchema>;

const consultingModelOptions: SelectOption[] = [
  { value: 'advisory_retainer', label: 'Advisory Retainer' },
  { value: 'project_based_consulting', label: 'Project-Based Consulting' },
  { value: 'fractional_cfo_model', label: 'Fractional CFO Model' },
  { value: 'transformation_partner', label: 'Transformation Partner' },
  { value: 'hybrid_model', label: 'Hybrid Model' }
];

const consultingAreaOptions: SelectOption[] = [
  { value: 'financial_planning_analysis', label: 'Financial Planning & Analysis' },
  { value: 'cashflow_working_capital', label: 'Cashflow & Working Capital' },
  { value: 'profitability_optimization', label: 'Profitability Optimization' },
  { value: 'tax_strategy', label: 'Tax Strategy' },
  { value: 'compliance_governance', label: 'Compliance & Governance' },
  { value: 'investor_readiness', label: 'Investor Readiness' }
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

const AddFinancialConsultingServicesPage: FC<AddFinancialConsultingServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<FinancialConsultingFormData>({
    resolver: zodResolver(financialConsultingServiceSchema),
    defaultValues: {
      consultingModel: '',
      primaryConsultingArea: '',
      secondaryConsultingArea: '',
      serviceRegion: 'national',
      targetClientType: 'smb',
      consultantTeamSize: 4,
      yearsInOperation: 0,
      financialAuditIncluded: 'yes',
      budgetingPlanningIncluded: 'yes',
      cashflowManagementIncluded: 'yes',
      financialModelingIncluded: 'yes',
      taxPlanningIncluded: 'yes',
      complianceReviewIncluded: 'yes',
      boardReportingIncluded: 'no',
      averageEngagementWeeks: 8,
      responseSlaHours: 8,
      communicationChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: FinancialConsultingFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'consulting_firm',
        sellerSubType: 'financial_consulting',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Financial Consulting Service Payload:', payload);
      toast.success('Financial consulting service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add financial consulting service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Financial Consulting Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Consulting Firm • Subcategory: Financial Consulting
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Financial Consulting Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Service Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Consulting Model *" options={consultingModelOptions} {...register('consultingModel')} error={errors.consultingModel?.message} />
          <FormSelect label="Primary Consulting Area *" options={consultingAreaOptions} {...register('primaryConsultingArea')} error={errors.primaryConsultingArea?.message} />
          <FormSelect label="Secondary Consulting Area *" options={consultingAreaOptions} {...register('secondaryConsultingArea')} error={errors.secondaryConsultingArea?.message} />
          <FormSelect label="Service Region *" options={serviceRegionOptions} {...register('serviceRegion')} error={errors.serviceRegion?.message} />
          <FormSelect label="Target Client Type *" options={targetClientTypeOptions} {...register('targetClientType')} error={errors.targetClientType?.message} />
          <FormInput type="number" label="Consultant Team Size *" {...register('consultantTeamSize', { valueAsNumber: true })} error={errors.consultantTeamSize?.message} />
          <FormInput type="number" label="Years in Operation *" {...register('yearsInOperation', { valueAsNumber: true })} error={errors.yearsInOperation?.message} />
          <FormSelect label="Financial Audit Included *" options={yesNoOptions} {...register('financialAuditIncluded')} error={errors.financialAuditIncluded?.message} />
          <FormSelect label="Budgeting & Planning Included *" options={yesNoOptions} {...register('budgetingPlanningIncluded')} error={errors.budgetingPlanningIncluded?.message} />
          <FormSelect label="Cashflow Management Included *" options={yesNoOptions} {...register('cashflowManagementIncluded')} error={errors.cashflowManagementIncluded?.message} />
          <FormSelect label="Financial Modeling Included *" options={yesNoOptions} {...register('financialModelingIncluded')} error={errors.financialModelingIncluded?.message} />
          <FormSelect label="Tax Planning Included *" options={yesNoOptions} {...register('taxPlanningIncluded')} error={errors.taxPlanningIncluded?.message} />
          <FormSelect label="Compliance Review Included *" options={yesNoOptions} {...register('complianceReviewIncluded')} error={errors.complianceReviewIncluded?.message} />
          <FormSelect label="Board Reporting Included *" options={yesNoOptions} {...register('boardReportingIncluded')} error={errors.boardReportingIncluded?.message} />
          <FormInput type="number" label="Average Engagement (Weeks) *" {...register('averageEngagementWeeks', { valueAsNumber: true })} error={errors.averageEngagementWeeks?.message} />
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
          placeholder="Describe consulting approach, key expertise, client success stories, and financial analysis methodology..."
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

export default AddFinancialConsultingServicesPage;
