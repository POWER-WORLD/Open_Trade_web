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

const coursesProductSchema = z.object({
  courseTitle: z.string().min(5, 'Course title must be at least 5 characters'),
  courseCategory: z.string().min(1, 'Please select course category'),
  difficultyLevel: z.string().min(1, 'Please select difficulty level'),
  language: z.string().min(2, 'Language is required'),
  instructorName: z.string().min(2, 'Instructor name is required'),
  instructorExperienceYears: z.number().int().min(0, 'Experience cannot be negative'),
  totalModules: z.number().int().min(1, 'At least 1 module is required'),
  totalLessons: z.number().int().min(1, 'At least 1 lesson is required'),
  totalDurationHours: z.number().min(0.5, 'Duration must be at least 0.5 hours'),
  learningMode: z.string().min(1, 'Please select learning mode'),
  accessDurationDays: z.number().int().min(0, 'Access duration cannot be negative'),
  liveSessionIncluded: z.string().min(1, 'Please select live session option'),
  assignmentsIncluded: z.string().min(1, 'Please select assignments option'),
  certificateType: z.string().min(1, 'Please select certificate type'),
  examRequired: z.string().min(1, 'Please select exam requirement'),
  passingScorePercent: z.number().int().min(0, 'Passing score cannot be negative').max(100, 'Passing score cannot exceed 100'),
  communityAccess: z.string().min(1, 'Please select community access'),
  supportLevel: z.string().min(1, 'Please select support level'),
  refundPolicyDays: z.number().int().min(0, 'Refund policy days cannot be negative'),
  complianceRequirement: z.string().min(2, 'Compliance requirement is required'),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  productionCost: z.number().min(0, 'Production cost cannot be negative').optional(),
  sellingPrice: z.number().min(0.01, 'Selling price must be greater than 0').optional(),
  discountedPrice: z.number().min(0.01, 'Discounted price must be greater than 0').optional(),
  seatsAvailable: z.number().int().min(0, 'Seats available cannot be negative').optional(),
  enrollmentLimitPerBatch: z.number().int().min(0, 'Enrollment limit cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddCoursesProductPageProps {
  editPayload?: any;
}

const courseCategoryOptions = [
  { value: 'technology', label: 'Technology & Programming' },
  { value: 'business', label: 'Business & Entrepreneurship' },
  { value: 'marketing', label: 'Marketing & Sales' },
  { value: 'design', label: 'Design & Creativity' },
  { value: 'language', label: 'Language Learning' },
  { value: 'exam_prep', label: 'Exam Preparation' },
  { value: 'professional_skills', label: 'Professional Skills' }
];

const difficultyOptions = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
  { value: 'all_levels', label: 'All Levels' }
];

const learningModeOptions = [
  { value: 'self_paced', label: 'Self-paced' },
  { value: 'cohort_based', label: 'Cohort-based' },
  { value: 'hybrid', label: 'Hybrid (Self-paced + Live)' },
  { value: 'live_only', label: 'Live Only' }
];

const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const certificateTypeOptions = [
  { value: 'none', label: 'No Certificate' },
  { value: 'completion', label: 'Completion Certificate' },
  { value: 'merit_based', label: 'Merit-based Certificate' },
  { value: 'accredited', label: 'Accredited Certificate' }
];

const supportLevelOptions = [
  { value: 'community_only', label: 'Community Only' },
  { value: 'email_support', label: 'Email Support' },
  { value: 'priority_support', label: 'Priority Support' },
  { value: 'mentor_support', label: 'Dedicated Mentor Support' }
];

const communityAccessOptions = [
  { value: 'none', label: 'No Community Access' },
  { value: 'course_forum', label: 'Course Forum' },
  { value: 'private_group', label: 'Private Group' },
  { value: 'lifetime_community', label: 'Lifetime Community Access' }
];

const taxClassOptions = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'zero_rated_export', label: 'Zero Rated Export' }
];

const AddCoursesProductPage: React.FC<AddCoursesProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(coursesProductSchema),
    defaultValues: {
      courseCategory: '',
      difficultyLevel: '',
      instructorExperienceYears: 0,
      totalModules: 1,
      totalLessons: 1,
      totalDurationHours: 1,
      learningMode: '',
      accessDurationDays: 365,
      liveSessionIncluded: 'no',
      assignmentsIncluded: 'yes',
      certificateType: '',
      examRequired: 'no',
      passingScorePercent: 60,
      communityAccess: '',
      supportLevel: '',
      refundPolicyDays: 7,
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'digital_product',
        sellerSubType: 'courses',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Courses Payload:', payload);
      toast.success('Course product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add course product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Online Course Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Digital Product • Subcategory: Online Courses
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Course'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Course Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Course Title *" {...register('courseTitle')} error={errors.courseTitle?.message} />
          <FormSelect label="Course Category *" options={courseCategoryOptions} {...register('courseCategory')} error={errors.courseCategory?.message} />
          <FormSelect label="Difficulty Level *" options={difficultyOptions} {...register('difficultyLevel')} error={errors.difficultyLevel?.message} />
          <FormInput label="Language *" {...register('language')} error={errors.language?.message} />
          <FormInput label="Instructor Name *" {...register('instructorName')} error={errors.instructorName?.message} />
          <FormInput type="number" label="Instructor Experience (Years)" {...register('instructorExperienceYears', { valueAsNumber: true })} error={errors.instructorExperienceYears?.message} />
          <FormInput type="number" label="Total Modules" {...register('totalModules', { valueAsNumber: true })} error={errors.totalModules?.message} />
          <FormInput type="number" label="Total Lessons" {...register('totalLessons', { valueAsNumber: true })} error={errors.totalLessons?.message} />
          <FormInput type="number" step="0.5" label="Total Duration (Hours)" {...register('totalDurationHours', { valueAsNumber: true })} error={errors.totalDurationHours?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Delivery, Certification & Support</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormSelect label="Learning Mode *" options={learningModeOptions} {...register('learningMode')} error={errors.learningMode?.message} />
          <FormInput type="number" label="Access Duration (Days)" {...register('accessDurationDays', { valueAsNumber: true })} error={errors.accessDurationDays?.message} />
          <FormSelect label="Live Sessions Included *" options={yesNoOptions} {...register('liveSessionIncluded')} error={errors.liveSessionIncluded?.message} />
          <FormSelect label="Assignments Included *" options={yesNoOptions} {...register('assignmentsIncluded')} error={errors.assignmentsIncluded?.message} />
          <FormSelect label="Certificate Type *" options={certificateTypeOptions} {...register('certificateType')} error={errors.certificateType?.message} />
          <FormSelect label="Exam Required *" options={yesNoOptions} {...register('examRequired')} error={errors.examRequired?.message} />
          <FormInput type="number" label="Passing Score (%)" {...register('passingScorePercent', { valueAsNumber: true })} error={errors.passingScorePercent?.message} />
          <FormSelect label="Community Access *" options={communityAccessOptions} {...register('communityAccess')} error={errors.communityAccess?.message} />
          <FormSelect label="Support Level *" options={supportLevelOptions} {...register('supportLevel')} error={errors.supportLevel?.message} />
          <FormInput type="number" label="Refund Policy (Days)" {...register('refundPolicyDays', { valueAsNumber: true })} error={errors.refundPolicyDays?.message} />
          <FormInput label="Compliance Requirement *" placeholder="e.g. instructor disclosure, accreditation, policy links" {...register('complianceRequirement')} error={errors.complianceRequirement?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Course Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Add complete course details: target audience, learning outcomes, module structure, assessment rules, certification criteria, support model, and post-purchase learner journey..."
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

export default AddCoursesProductPage;
