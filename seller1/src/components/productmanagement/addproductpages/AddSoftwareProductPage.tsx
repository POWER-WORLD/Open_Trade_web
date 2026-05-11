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

const softwareProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  softwareCategory: z.string().min(1, 'Please select software category'),
  softwareType: z.string().min(1, 'Please select software type'),
  productVersion: z.string().min(2, 'Product version is required'),
  targetPlatform: z.string().min(1, 'Please select target platform'),
  deploymentModel: z.string().min(1, 'Please select deployment model'),
  licenseType: z.string().min(1, 'Please select license type'),
  billingCycle: z.string().min(1, 'Please select billing cycle'),
  freeTrialDays: z.number().int().min(0, 'Free trial days cannot be negative'),
  userLimitType: z.string().min(1, 'Please select user limit type'),
  maxUsers: z.number().int().min(1, 'Max users must be at least 1'),
  featureTier: z.string().min(1, 'Please select feature tier'),
  integrationSupport: z.string().min(1, 'Please select integration support level'),
  apiAccessIncluded: z.string().min(1, 'Please select API access option'),
  supportLevel: z.string().min(1, 'Please select support level'),
  onboardingMode: z.string().min(1, 'Please select onboarding mode'),
  slaUptimePercent: z.number().min(0).max(100, 'SLA uptime should be between 0 and 100'),
  complianceStandard: z.string().min(1, 'Please select compliance standard'),
  releaseCadence: z.string().min(1, 'Please select release cadence'),
  costPerLicense: z.number().min(0, 'Cost per license cannot be negative').optional(),
  sellingPricePerLicense: z.number().min(0.01, 'Selling price per license must be greater than 0').optional(),
  annualPlanPrice: z.number().min(0.01, 'Annual plan price must be greater than 0').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  licenseSkuPrefix: z.string().min(2, 'License SKU prefix is required').optional(),
  activeLicenses: z.number().int().min(0, 'Active licenses cannot be negative').optional(),
  renewalBufferDays: z.number().int().min(0, 'Renewal buffer days cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddSoftwareProductPageProps {
  editPayload?: any;
}

const softwareCategoryOptions = [
  { value: 'business_productivity', label: 'Business Productivity' },
  { value: 'crm_erp', label: 'CRM / ERP' },
  { value: 'security', label: 'Security Software' },
  { value: 'developer_tools', label: 'Developer Tools' },
  { value: 'design_creative', label: 'Design & Creative' },
  { value: 'education', label: 'Education Software' }
];

const softwareTypeOptions = [
  { value: 'saas', label: 'SaaS' },
  { value: 'desktop_app', label: 'Desktop App' },
  { value: 'mobile_app', label: 'Mobile App' },
  { value: 'plugin_extension', label: 'Plugin / Extension' },
  { value: 'api_service', label: 'API Service' }
];

const targetPlatformOptions = [
  { value: 'web', label: 'Web' },
  { value: 'windows', label: 'Windows' },
  { value: 'macos', label: 'macOS' },
  { value: 'linux', label: 'Linux' },
  { value: 'android', label: 'Android' },
  { value: 'ios', label: 'iOS' },
  { value: 'cross_platform', label: 'Cross Platform' }
];

const deploymentModelOptions = [
  { value: 'cloud_hosted', label: 'Cloud Hosted' },
  { value: 'on_premise', label: 'On-Premise' },
  { value: 'hybrid', label: 'Hybrid Deployment' }
];

const licenseTypeOptions = [
  { value: 'single_user', label: 'Single User License' },
  { value: 'team_license', label: 'Team License' },
  { value: 'enterprise_license', label: 'Enterprise License' },
  { value: 'usage_based', label: 'Usage-based License' }
];

const billingCycleOptions = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'annual', label: 'Annual' },
  { value: 'one_time', label: 'One-time' }
];

const userLimitTypeOptions = [
  { value: 'fixed_users', label: 'Fixed Users' },
  { value: 'seat_based', label: 'Seat Based' },
  { value: 'unlimited_users', label: 'Unlimited Users' }
];

const featureTierOptions = [
  { value: 'basic', label: 'Basic' },
  { value: 'standard', label: 'Standard' },
  { value: 'pro', label: 'Pro' },
  { value: 'enterprise', label: 'Enterprise' }
];

const integrationSupportOptions = [
  { value: 'none', label: 'No Integrations' },
  { value: 'limited', label: 'Limited Integrations' },
  { value: 'standard', label: 'Standard Integrations' },
  { value: 'advanced', label: 'Advanced Integrations' }
];

const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const supportLevelOptions = [
  { value: 'email_only', label: 'Email Only' },
  { value: 'business_hours', label: 'Business Hours Support' },
  { value: 'priority', label: 'Priority Support' },
  { value: '24x7', label: '24x7 Support' }
];

const onboardingModeOptions = [
  { value: 'self_serve', label: 'Self-serve Onboarding' },
  { value: 'guided_setup', label: 'Guided Setup' },
  { value: 'dedicated_manager', label: 'Dedicated Onboarding Manager' }
];

const complianceStandardOptions = [
  { value: 'none', label: 'No Specific Compliance' },
  { value: 'gdpr', label: 'GDPR' },
  { value: 'soc2', label: 'SOC 2' },
  { value: 'iso_27001', label: 'ISO 27001' },
  { value: 'hipaa', label: 'HIPAA' }
];

const releaseCadenceOptions = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Bi-weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' }
];

const taxClassOptions = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'zero_rated_export', label: 'Zero Rated Export' }
];

const AddSoftwareProductPage: React.FC<AddSoftwareProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(softwareProductSchema),
    defaultValues: {
      softwareCategory: '',
      softwareType: '',
      targetPlatform: '',
      deploymentModel: '',
      licenseType: '',
      billingCycle: '',
      freeTrialDays: 14,
      userLimitType: '',
      maxUsers: 1,
      featureTier: '',
      integrationSupport: '',
      apiAccessIncluded: 'yes',
      supportLevel: '',
      onboardingMode: '',
      slaUptimePercent: 99.9,
      complianceStandard: '',
      releaseCadence: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'digital_product',
        sellerSubType: 'software',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Software Product Payload:', payload);
      toast.success('Software product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add software product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Software Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Digital Product • Subcategory: Software &amp; Apps
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Software Product'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Software Basics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Software Category *" options={softwareCategoryOptions} {...register('softwareCategory')} error={errors.softwareCategory?.message} />
          <FormSelect label="Software Type *" options={softwareTypeOptions} {...register('softwareType')} error={errors.softwareType?.message} />
          <FormInput label="Product Version *" placeholder="e.g. v2.5" {...register('productVersion')} error={errors.productVersion?.message} />
          <FormSelect label="Target Platform *" options={targetPlatformOptions} {...register('targetPlatform')} error={errors.targetPlatform?.message} />
          <FormSelect label="Deployment Model *" options={deploymentModelOptions} {...register('deploymentModel')} error={errors.deploymentModel?.message} />
          <FormSelect label="Feature Tier *" options={featureTierOptions} {...register('featureTier')} error={errors.featureTier?.message} />
          <FormSelect label="Release Cadence *" options={releaseCadenceOptions} {...register('releaseCadence')} error={errors.releaseCadence?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Licensing, Access & Support</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormSelect label="License Type *" options={licenseTypeOptions} {...register('licenseType')} error={errors.licenseType?.message} />
          <FormSelect label="Billing Cycle *" options={billingCycleOptions} {...register('billingCycle')} error={errors.billingCycle?.message} />
          <FormInput type="number" label="Free Trial (Days)" {...register('freeTrialDays', { valueAsNumber: true })} error={errors.freeTrialDays?.message} />
          <FormSelect label="User Limit Type *" options={userLimitTypeOptions} {...register('userLimitType')} error={errors.userLimitType?.message} />
          <FormInput type="number" label="Max Users *" {...register('maxUsers', { valueAsNumber: true })} error={errors.maxUsers?.message} />
          <FormSelect label="Integration Support *" options={integrationSupportOptions} {...register('integrationSupport')} error={errors.integrationSupport?.message} />
          <FormSelect label="API Access Included *" options={yesNoOptions} {...register('apiAccessIncluded')} error={errors.apiAccessIncluded?.message} />
          <FormSelect label="Support Level *" options={supportLevelOptions} {...register('supportLevel')} error={errors.supportLevel?.message} />
          <FormSelect label="Onboarding Mode *" options={onboardingModeOptions} {...register('onboardingMode')} error={errors.onboardingMode?.message} />
          <FormInput type="number" step="0.1" label="SLA Uptime (%)" {...register('slaUptimePercent', { valueAsNumber: true })} error={errors.slaUptimePercent?.message} />
          <FormSelect label="Compliance Standard *" options={complianceStandardOptions} {...register('complianceStandard')} error={errors.complianceStandard?.message} />
          <FormSelect label="Release Cadence *" options={releaseCadenceOptions} {...register('releaseCadence')} error={errors.releaseCadence?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Capture software scope, access model, onboarding, integrations, compliance, release cadence, and support commitments..."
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

export default AddSoftwareProductPage;
