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

interface AddCoachingServicesPageProps {
  editPayload?: EditPayload;
}

const coachingServiceSchema = z.object({
  serviceName: z.string().min(3, 'Service name must be at least 3 characters'),
  coachingCategory: z.string().min(1, 'Please select coaching category'),
  learnerLevel: z.string().min(1, 'Please select learner level'),
  deliveryMode: z.string().min(1, 'Please select delivery mode'),
  batchType: z.string().min(1, 'Please select batch type'),
  classDurationMinutes: z.number().int().min(15, 'Class duration should be at least 15 minutes'),
  sessionsPerWeek: z.number().int().min(1, 'Sessions per week should be at least 1'),
  totalProgramWeeks: z.number().int().min(1, 'Program duration should be at least 1 week'),
  demoSessionAvailable: z.string().min(1, 'Please select demo session availability'),
  recordingProvided: z.string().min(1, 'Please select recording availability'),
  studyMaterialIncluded: z.string().min(1, 'Please select study material option'),
  assignmentIncluded: z.string().min(1, 'Please select assignment option'),
  certificateProvided: z.string().min(1, 'Please select certificate option'),
  assessmentType: z.string().min(1, 'Please select assessment type'),
  supportChannel: z.string().min(1, 'Please select support channel'),
  languageOfInstruction: z.string().min(2, 'Please enter language of instruction'),
  classFee: z.number().min(0, 'Class fee cannot be negative').optional(),
  programFee: z.number().min(0, 'Program fee cannot be negative').optional(),
  oneOnOnePremiumFee: z.number().min(0, 'One-on-one premium fee cannot be negative').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  serviceCode: z.string().min(3, 'Service code is required').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

type CoachingFormData = z.infer<typeof coachingServiceSchema>;

const coachingCategoryOptions: SelectOption[] = [
  { value: 'academic', label: 'Academic Coaching' },
  { value: 'career_skill', label: 'Career Skill Coaching' },
  { value: 'fitness_wellness', label: 'Fitness & Wellness Coaching' },
  { value: 'language_learning', label: 'Language Learning' },
  { value: 'exam_preparation', label: 'Exam Preparation' },
  { value: 'business_mentoring', label: 'Business Mentoring' }
];

const learnerLevelOptions: SelectOption[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
  { value: 'all_levels', label: 'All Levels' }
];

const deliveryModeOptions: SelectOption[] = [
  { value: 'live_online', label: 'Live Online' },
  { value: 'recorded', label: 'Recorded Course' },
  { value: 'hybrid', label: 'Hybrid (Live + Recorded)' }
];

const batchTypeOptions: SelectOption[] = [
  { value: 'group', label: 'Group Batch' },
  { value: 'one_on_one', label: 'One-on-One' },
  { value: 'both', label: 'Both Group and One-on-One' }
];

const yesNoOptions: SelectOption[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const assessmentTypeOptions: SelectOption[] = [
  { value: 'quiz', label: 'Quiz Based' },
  { value: 'assignment', label: 'Assignment Based' },
  { value: 'project', label: 'Project Based' },
  { value: 'mixed', label: 'Mixed Assessments' }
];

const supportChannelOptions: SelectOption[] = [
  { value: 'email', label: 'Email Support' },
  { value: 'chat', label: 'Chat Support' },
  { value: 'community_group', label: 'Community Group' },
  { value: 'mixed', label: 'Mixed Support Channels' }
];

const taxClassOptions: SelectOption[] = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

const AddCoachingServicesPage: FC<AddCoachingServicesPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<CoachingFormData>({
    resolver: zodResolver(coachingServiceSchema),
    defaultValues: {
      coachingCategory: '',
      learnerLevel: 'all_levels',
      deliveryMode: 'live_online',
      batchType: 'group',
      classDurationMinutes: 60,
      sessionsPerWeek: 3,
      totalProgramWeeks: 8,
      demoSessionAvailable: 'yes',
      recordingProvided: 'yes',
      studyMaterialIncluded: 'yes',
      assignmentIncluded: 'yes',
      certificateProvided: 'yes',
      assessmentType: 'mixed',
      supportChannel: 'mixed',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: CoachingFormData): Promise<void> => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'online_service',
        sellerSubType: 'coaching',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerService?.(payload);
      console.log('Coaching Service Payload:', payload);
      toast.success('Coaching service added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add coaching service');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Coaching & Training Service</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Online Service Provider • Subcategory: Coaching & Training
          </p>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Coaching Service'}
          </Button>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Program Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Service Name *" {...register('serviceName')} error={errors.serviceName?.message} />
          <FormSelect label="Coaching Category *" options={coachingCategoryOptions} {...register('coachingCategory')} error={errors.coachingCategory?.message} />
          <FormSelect label="Learner Level *" options={learnerLevelOptions} {...register('learnerLevel')} error={errors.learnerLevel?.message} />
          <FormSelect label="Delivery Mode *" options={deliveryModeOptions} {...register('deliveryMode')} error={errors.deliveryMode?.message} />
          <FormSelect label="Batch Type *" options={batchTypeOptions} {...register('batchType')} error={errors.batchType?.message} />
          <FormInput type="number" label="Class Duration (Minutes) *" {...register('classDurationMinutes', { valueAsNumber: true })} error={errors.classDurationMinutes?.message} />
          <FormInput type="number" label="Sessions per Week *" {...register('sessionsPerWeek', { valueAsNumber: true })} error={errors.sessionsPerWeek?.message} />
          <FormInput type="number" label="Program Duration (Weeks) *" {...register('totalProgramWeeks', { valueAsNumber: true })} error={errors.totalProgramWeeks?.message} />
          <FormInput label="Language of Instruction *" placeholder="e.g. English + Hindi" {...register('languageOfInstruction')} error={errors.languageOfInstruction?.message} />
          <FormSelect label="Demo Session Available *" options={yesNoOptions} {...register('demoSessionAvailable')} error={errors.demoSessionAvailable?.message} />
          <FormSelect label="Recording Provided *" options={yesNoOptions} {...register('recordingProvided')} error={errors.recordingProvided?.message} />
          <FormSelect label="Study Material Included *" options={yesNoOptions} {...register('studyMaterialIncluded')} error={errors.studyMaterialIncluded?.message} />
          <FormSelect label="Assignments Included *" options={yesNoOptions} {...register('assignmentIncluded')} error={errors.assignmentIncluded?.message} />
          <FormSelect label="Certificate Provided *" options={yesNoOptions} {...register('certificateProvided')} error={errors.certificateProvided?.message} />
          <FormSelect label="Assessment Type *" options={assessmentTypeOptions} {...register('assessmentType')} error={errors.assessmentType?.message} />
          <FormSelect label="Support Channel *" options={supportChannelOptions} {...register('supportChannel')} error={errors.supportChannel?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Service Description</h2>
        <RichTextEditor
          value={watch('description') || ''}
          onChange={(value) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe program structure, learning outcomes, teaching methodology, and certification details..."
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

export default AddCoachingServicesPage;
