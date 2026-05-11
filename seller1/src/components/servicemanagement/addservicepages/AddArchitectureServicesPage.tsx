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

interface AddArchitectureServicesPageProps {
  editPayload?: EditPayload;
}

const architectureServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  architectureServiceType: z.string().min(1, 'Please select architecture service type'),
  projectTypeFocus: z.string().min(1, 'Please select project type focus'),
  professionalRole: z.string().min(1, 'Please select professional role'),
  licenseRegistrationNumber: z.string().min(5, 'License/registration number is required'),
  yearsOfExperience: z.number().int().min(0, 'Experience cannot be negative'),
  serviceMode: z.string().min(1, 'Please select service mode'),
  projectCoverageArea: z.string().min(2, 'Please enter project coverage area'),
  designConsultationIncluded: z.string().min(1, 'Please select design consultation option'),
  siteVisitIncluded: z.string().min(1, 'Please select site visit option'),
  structuralPlanningIncluded: z.string().min(1, 'Please select structural planning option'),
  interiorPlanningIncluded: z.string().min(1, 'Please select interior planning option'),
  '3dVisualizationIncluded': z.string().min(1, 'Please select 3D visualization option'),
  permitDocumentationIncluded: z.string().min(1, 'Please select permit documentation option'),
  projectTimelineWeeks: z.number().int().min(1, 'Project timeline should be at least 1 week'),
  revisionsIncluded: z.number().int().min(0, 'Revisions included cannot be negative'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  consultationFee: z.number().min(0, 'Consultation fee cannot be negative').optional(),
  designFee: z.number().min(0, 'Design fee cannot be negative').optional(),
  siteVisitFee: z.number().min(0, 'Site visit fee cannot be negative').optional(),
  projectManagementFee: z.number().min(0, 'Project management fee cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type ArchitectureFormData = z.infer<typeof architectureServiceSchema>;

const architectureServiceTypeOptions: SelectOption[] = [
  { value: 'architectural_design', label: 'Architectural Design' },
  { value: 'interior_design', label: 'Interior Design' },
  { value: 'structural_engineering', label: 'Structural Engineering' },
  { value: 'urban_planning', label: 'Urban Planning' },
  { value: 'renovation_remodeling', label: 'Renovation & Remodeling' },
  { value: 'turnkey_project_consulting', label: 'Turnkey Project Consulting' }
];

const projectTypeFocusOptions: SelectOption[] = [
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'industrial', label: 'Industrial' },
  { value: 'mixed_use', label: 'Mixed-use Projects' }
];

const professionalRoleOptions: SelectOption[] = [
  { value: 'architect', label: 'Architect' },
  { value: 'civil_engineer', label: 'Civil Engineer' },
  { value: 'structural_engineer', label: 'Structural Engineer' },
  { value: 'interior_designer', label: 'Interior Designer' },
  { value: 'architectural_consultant', label: 'Architectural Consultant' }
];

const serviceModeOptions: SelectOption[] = [
  { value: 'online_only', label: 'Online Only' },
  { value: 'offline_only', label: 'Offline Only' },
  { value: 'hybrid', label: 'Hybrid (Online + Offline)' }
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

const AddArchitectureServicesPage: FC<AddArchitectureServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<ArchitectureFormData>({
    resolver: zodResolver(architectureServiceSchema),
    defaultValues: {
      architectureServiceType: '',
      projectTypeFocus: 'residential',
      professionalRole: '',
      yearsOfExperience: 0,
      serviceMode: 'hybrid',
      designConsultationIncluded: 'yes',
      siteVisitIncluded: 'yes',
      structuralPlanningIncluded: 'no',
      interiorPlanningIncluded: 'yes',
      '3dVisualizationIncluded': 'yes',
      permitDocumentationIncluded: 'no',
      projectTimelineWeeks: 4,
      revisionsIncluded: 2,
      responseSlaHours: 24,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: ArchitectureFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'professional_service',
        sellerSubType: 'architecture',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Architecture Service Payload:', payload);
      toast.success('Architecture service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add architecture service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Architecture & Engineering Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Licensed Professional Service • Subcategory: Architecture & Engineering
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Architecture Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Professional Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Architecture Service Type *" options={architectureServiceTypeOptions} {...register('architectureServiceType')} error={errors.architectureServiceType?.message} />
          <FormSelect label="Project Type Focus *" options={projectTypeFocusOptions} {...register('projectTypeFocus')} error={errors.projectTypeFocus?.message} />
          <FormSelect label="Professional Role *" options={professionalRoleOptions} {...register('professionalRole')} error={errors.professionalRole?.message} />
          <FormInput label="License / Registration Number *" {...register('licenseRegistrationNumber')} error={errors.licenseRegistrationNumber?.message} />
          <FormInput type="number" label="Years of Experience *" {...register('yearsOfExperience', { valueAsNumber: true })} error={errors.yearsOfExperience?.message} />
          <FormSelect label="Service Mode *" options={serviceModeOptions} {...register('serviceMode')} error={errors.serviceMode?.message} />
          <FormInput label="Project Coverage Area *" placeholder="e.g. Ahmedabad, Gandhinagar" {...register('projectCoverageArea')} error={errors.projectCoverageArea?.message} />
          <FormSelect label="Design Consultation Included *" options={yesNoOptions} {...register('designConsultationIncluded')} error={errors.designConsultationIncluded?.message} />
          <FormSelect label="Site Visit Included *" options={yesNoOptions} {...register('siteVisitIncluded')} error={errors.siteVisitIncluded?.message} />
          <FormSelect label="Structural Planning Included *" options={yesNoOptions} {...register('structuralPlanningIncluded')} error={errors.structuralPlanningIncluded?.message} />
          <FormSelect label="Interior Planning Included *" options={yesNoOptions} {...register('interiorPlanningIncluded')} error={errors.interiorPlanningIncluded?.message} />
          <FormSelect label="3D Visualization Included *" options={yesNoOptions} {...register('3dVisualizationIncluded')} error={errors['3dVisualizationIncluded']?.message} />
          <FormSelect label="Permit Documentation Included *" options={yesNoOptions} {...register('permitDocumentationIncluded')} error={errors.permitDocumentationIncluded?.message} />
          <FormInput type="number" label="Project Timeline (Weeks) *" {...register('projectTimelineWeeks', { valueAsNumber: true })} error={errors.projectTimelineWeeks?.message} />
          <FormInput type="number" label="Revisions Included *" {...register('revisionsIncluded', { valueAsNumber: true })} error={errors.revisionsIncluded?.message} />
          <FormInput type="number" step="1" label="Response SLA (Hours) *" {...register('responseSlaHours', { valueAsNumber: true })} error={errors.responseSlaHours?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe design workflow, deliverables, project phases, and exclusions..."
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

export default AddArchitectureServicesPage;
