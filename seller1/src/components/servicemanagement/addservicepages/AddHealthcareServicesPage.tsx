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

interface AddHealthcareServicesPageProps {
  editPayload?: EditPayload;
}

const healthcareServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  healthcareServiceType: z.string().min(1, 'Please select healthcare service type'),
  providerQualification: z.string().min(1, 'Please select provider qualification'),
  licenseRegistrationNumber: z.string().min(5, 'License/registration number is required'),
  specializationArea: z.string().min(2, 'Please enter specialization area'),
  serviceMode: z.string().min(1, 'Please select service mode'),
  consultationFormat: z.string().min(1, 'Please select consultation format'),
  targetPatientType: z.string().min(1, 'Please select target patient type'),
  yearsOfExperience: z.number().int().min(0, 'Experience cannot be negative'),
  appointmentRequired: z.string().min(1, 'Please select appointment requirement'),
  emergencySupportAvailable: z.string().min(1, 'Please select emergency support option'),
  followupIncluded: z.string().min(1, 'Please select follow-up option'),
  digitalPrescriptionAvailable: z.string().min(1, 'Please select digital prescription option'),
  homeVisitAvailable: z.string().min(1, 'Please select home visit option'),
  consultationDurationMinutes: z.number().int().min(10, 'Consultation duration must be at least 10 minutes'),
  responseSlaHours: z.number().min(1, 'Response SLA should be at least 1 hour'),
  confidentialityCompliance: z.string().min(1, 'Please select confidentiality compliance option'),
  firstConsultationFee: z.number().min(0, 'First consultation fee cannot be negative').optional(),
  followupConsultationFee: z.number().min(0, 'Follow-up consultation fee cannot be negative').optional(),
  homeVisitFee: z.number().min(0, 'Home visit fee cannot be negative').optional(),
  emergencySupportFee: z.number().min(0, 'Emergency support fee cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type HealthcareFormData = z.infer<typeof healthcareServiceSchema>;

const healthcareServiceTypeOptions: SelectOption[] = [
  { value: 'general_physician', label: 'General Physician' },
  { value: 'specialist_consultation', label: 'Specialist Consultation' },
  { value: 'mental_wellness', label: 'Mental Wellness / Counseling' },
  { value: 'physiotherapy', label: 'Physiotherapy' },
  { value: 'nutrition_diet', label: 'Nutrition & Diet Consultation' },
  { value: 'preventive_healthcare', label: 'Preventive Healthcare' }
];

const providerQualificationOptions: SelectOption[] = [
  { value: 'mbbs', label: 'MBBS' },
  { value: 'md_ms', label: 'MD / MS' },
  { value: 'bams_bhms', label: 'BAMS / BHMS' },
  { value: 'licensed_therapist', label: 'Licensed Therapist' },
  { value: 'clinical_dietitian', label: 'Clinical Dietitian' }
];

const serviceModeOptions: SelectOption[] = [
  { value: 'online_only', label: 'Online Only' },
  { value: 'offline_only', label: 'Offline Only' },
  { value: 'hybrid', label: 'Hybrid (Online + Offline)' }
];

const consultationFormatOptions: SelectOption[] = [
  { value: 'video_call', label: 'Video Call' },
  { value: 'phone_call', label: 'Phone Call' },
  { value: 'in_person', label: 'In-person Visit' },
  { value: 'mixed', label: 'Mixed Formats' }
];

const targetPatientTypeOptions: SelectOption[] = [
  { value: 'adults', label: 'Adults' },
  { value: 'children', label: 'Children' },
  { value: 'elderly', label: 'Elderly' },
  { value: 'all_age_groups', label: 'All Age Groups' }
];

const yesNoOptions: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const confidentialityComplianceOptions: SelectOption[] = [
  { value: 'basic_confidentiality', label: 'Basic Confidentiality' },
  { value: 'hipaa_like', label: 'HIPAA-like Practice' },
  { value: 'regional_health_regulation', label: 'Regional Health Regulation Compliant' }
];

const taxClassOptions: SelectOption[] = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

const AddHealthcareServicesPage: FC<AddHealthcareServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<HealthcareFormData>({
    resolver: zodResolver(healthcareServiceSchema),
    defaultValues: {
      healthcareServiceType: '',
      providerQualification: '',
      serviceMode: 'hybrid',
      consultationFormat: 'mixed',
      targetPatientType: 'all_age_groups',
      yearsOfExperience: 0,
      appointmentRequired: 'yes',
      emergencySupportAvailable: 'no',
      followupIncluded: 'yes',
      digitalPrescriptionAvailable: 'yes',
      homeVisitAvailable: 'no',
      consultationDurationMinutes: 30,
      responseSlaHours: 12,
      confidentialityCompliance: 'basic_confidentiality',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: HealthcareFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'professional_service',
        sellerSubType: 'healthcare',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Healthcare Service Payload:', payload);
      toast.success('Healthcare service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add healthcare service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Healthcare Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Licensed Professional Service • Subcategory: Healthcare Services
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Healthcare Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Professional Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Healthcare Service Type *" options={healthcareServiceTypeOptions} {...register('healthcareServiceType')} error={errors.healthcareServiceType?.message} />
          <FormSelect label="Provider Qualification *" options={providerQualificationOptions} {...register('providerQualification')} error={errors.providerQualification?.message} />
          <FormInput label="License / Registration Number *" {...register('licenseRegistrationNumber')} error={errors.licenseRegistrationNumber?.message} />
          <FormInput label="Specialization Area *" placeholder="e.g. Cardiology, Clinical Nutrition" {...register('specializationArea')} error={errors.specializationArea?.message} />
          <FormSelect label="Service Mode *" options={serviceModeOptions} {...register('serviceMode')} error={errors.serviceMode?.message} />
          <FormSelect label="Consultation Format *" options={consultationFormatOptions} {...register('consultationFormat')} error={errors.consultationFormat?.message} />
          <FormSelect label="Target Patient Type *" options={targetPatientTypeOptions} {...register('targetPatientType')} error={errors.targetPatientType?.message} />
          <FormInput type="number" label="Years of Experience *" {...register('yearsOfExperience', { valueAsNumber: true })} error={errors.yearsOfExperience?.message} />
          <FormSelect label="Appointment Required *" options={yesNoOptions} {...register('appointmentRequired')} error={errors.appointmentRequired?.message} />
          <FormSelect label="Emergency Support Available *" options={yesNoOptions} {...register('emergencySupportAvailable')} error={errors.emergencySupportAvailable?.message} />
          <FormSelect label="Follow-up Included *" options={yesNoOptions} {...register('followupIncluded')} error={errors.followupIncluded?.message} />
          <FormSelect label="Digital Prescription Available *" options={yesNoOptions} {...register('digitalPrescriptionAvailable')} error={errors.digitalPrescriptionAvailable?.message} />
          <FormSelect label="Home Visit Available *" options={yesNoOptions} {...register('homeVisitAvailable')} error={errors.homeVisitAvailable?.message} />
          <FormInput type="number" label="Consultation Duration (Minutes) *" {...register('consultationDurationMinutes', { valueAsNumber: true })} error={errors.consultationDurationMinutes?.message} />
          <FormInput type="number" step="1" label="Response SLA (Hours) *" {...register('responseSlaHours', { valueAsNumber: true })} error={errors.responseSlaHours?.message} />
          <FormSelect label="Confidentiality Compliance *" options={confidentialityComplianceOptions} {...register('confidentialityCompliance')} error={errors.confidentialityCompliance?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe treatment approach, diagnostic methods, consultation process, and post-consultation support..."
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

export default AddHealthcareServicesPage;
