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

const b2bSupplierProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  industrySegment: z.string().min(1, 'Please select industry segment'),
  productCategory: z.string().min(2, 'Product category is required'),
  brand: z.string().min(2, 'Brand is required'),
  supplierClass: z.string().min(1, 'Please select supplier class'),
  procurementType: z.string().min(1, 'Please select procurement type'),
  contractType: z.string().min(1, 'Please select contract type'),
  contractTermMonths: z.number().int().min(1, 'Contract term must be at least 1 month'),
  minimumCommitmentQty: z.number().int().min(1, 'Minimum commitment quantity must be at least 1'),
  leadTimeDays: z.number().int().min(1, 'Lead time must be at least 1 day'),
  dispatchModel: z.string().min(1, 'Please select dispatch model'),
  paymentTerms: z.string().min(1, 'Please select payment terms'),
  creditDays: z.number().int().min(0, 'Credit days cannot be negative'),
  qualityAgreement: z.string().min(1, 'Please select quality agreement type').optional(),
  complianceStandard: z.string().min(1, 'Please select compliance standard').optional(),
  incoterm: z.string().min(1, 'Please select incoterm'),
  hsCode: z.string().min(4, 'HS code is required').optional(),
  taxClass: z.string().min(1, 'Please select tax class').optional(),
  unitCost: z.number().min(0, 'Unit cost cannot be negative').optional(),
  contractPrice: z.number().min(0.01, 'Contract price must be greater than 0').optional(),
  listPrice: z.number().min(0.01, 'List price must be greater than 0').optional(),
  stockUnits: z.number().int().min(0, 'Stock units cannot be negative').optional(),
  reorderPointUnits: z.number().int().min(0, 'Reorder point cannot be negative').optional(),
  description: z.string().min(20, 'Description must be at least 20 characters')
});

interface AddB2BSupplierProductPageProps {
  editPayload?: any;
}

const industrySegmentOptions = [
  { value: 'retail_chain', label: 'Retail Chain Supply' },
  { value: 'hospitality', label: 'Hospitality' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'institutional', label: 'Institutional Buyers' },
  { value: 'government', label: 'Government Procurement' }
];

const supplierClassOptions = [
  { value: 'primary_vendor', label: 'Primary Vendor' },
  { value: 'secondary_vendor', label: 'Secondary Vendor' },
  { value: 'approved_vendor', label: 'Approved Vendor' },
  { value: 'strategic_partner', label: 'Strategic Partner' }
];

const procurementTypeOptions = [
  { value: 'rate_contract', label: 'Rate Contract' },
  { value: 'spot_purchase', label: 'Spot Purchase' },
  { value: 'blanket_order', label: 'Blanket Order' },
  { value: 'scheduled_supply', label: 'Scheduled Supply' }
];

const contractTypeOptions = [
  { value: 'annual', label: 'Annual Contract' },
  { value: 'quarterly', label: 'Quarterly Contract' },
  { value: 'project_based', label: 'Project-based Contract' },
  { value: 'open_ended', label: 'Open-ended Agreement' }
];

const dispatchModelOptions = [
  { value: 'ex_works', label: 'Ex-Works' },
  { value: 'supplier_delivered', label: 'Supplier Delivered' },
  { value: '3pl_managed', label: '3PL Managed' },
  { value: 'hybrid', label: 'Hybrid Dispatch' }
];

const paymentTermsOptions = [
  { value: 'advance', label: 'Advance Payment' },
  { value: 'net_15', label: 'Net 15' },
  { value: 'net_30', label: 'Net 30' },
  { value: 'net_45', label: 'Net 45' },
  { value: 'milestone_based', label: 'Milestone Based' }
];

const qualityAgreementOptions = [
  { value: 'sla_defined', label: 'SLA Defined' },
  { value: 'quality_plan_attached', label: 'Quality Plan Attached' },
  { value: 'inspection_on_delivery', label: 'Inspection on Delivery' },
  { value: 'batch_certified', label: 'Batch Certified' }
];

const complianceStandardOptions = [
  { value: 'iso_9001', label: 'ISO 9001' },
  { value: 'iso_14001', label: 'ISO 14001' },
  { value: 'ce', label: 'CE' },
  { value: 'bis', label: 'BIS' },
  { value: 'custom_compliance', label: 'Custom Compliance' }
];

const incotermOptions = [
  { value: 'exw', label: 'EXW' },
  { value: 'fob', label: 'FOB' },
  { value: 'cif', label: 'CIF' },
  { value: 'ddp', label: 'DDP' }
];

const taxClassOptions = [
  { value: 'gst_0', label: 'GST 0%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_28', label: 'GST 28%' }
];

const AddB2BSupplierProductPage: React.FC<AddB2BSupplierProductPageProps> = ({ editPayload }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(b2bSupplierProductSchema),
    defaultValues: {
      industrySegment: '',
      supplierClass: '',
      procurementType: '',
      contractType: '',
      contractTermMonths: 12,
      minimumCommitmentQty: 100,
      leadTimeDays: 5,
      dispatchModel: '',
      paymentTerms: '',
      creditDays: 0,
      incoterm: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'wholesaler',
        sellerSubType: 'b2b_supplier',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('B2B Supplier Product Payload:', payload);
      toast.success('B2B supplier product added successfully');
      reset();
    } catch (error) {
      toast.error('Failed to add B2B supplier product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add B2B Supplier Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Wholesaler • Subcategory: B2B Supplier
          </p>
        </div>

        <div className="flex gap-3">
          <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </ButtonAny>
          <ButtonAny type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Product'}
          </ButtonAny>
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">Supplier & Product Profile</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormSelect label="Industry Segment *" options={industrySegmentOptions} {...register('industrySegment')} error={errors.industrySegment?.message} />
          <FormInput label="Product Category *" {...register('productCategory')} error={errors.productCategory?.message} />
          <FormInput label="Brand *" {...register('brand')} error={errors.brand?.message} />
          <FormSelect label="Supplier Class *" options={supplierClassOptions} {...register('supplierClass')} error={errors.supplierClass?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Contract & Procurement Terms</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormSelect label="Procurement Type *" options={procurementTypeOptions} {...register('procurementType')} error={errors.procurementType?.message} />
          <FormSelect label="Contract Type *" options={contractTypeOptions} {...register('contractType')} error={errors.contractType?.message} />
          <FormInput type="number" label="Contract Term (Months) *" {...register('contractTermMonths', { valueAsNumber: true })} error={errors.contractTermMonths?.message} />
          <FormInput type="number" label="Minimum Commitment Qty *" {...register('minimumCommitmentQty', { valueAsNumber: true })} error={errors.minimumCommitmentQty?.message} />
          <FormInput type="number" label="Lead Time (Days) *" {...register('leadTimeDays', { valueAsNumber: true })} error={errors.leadTimeDays?.message} />
          <FormSelect label="Dispatch Model *" options={dispatchModelOptions} {...register('dispatchModel')} error={errors.dispatchModel?.message} />
          <FormSelect label="Payment Terms *" options={paymentTermsOptions} {...register('paymentTerms')} error={errors.paymentTerms?.message} />
          <FormInput type="number" label="Credit Days" {...register('creditDays', { valueAsNumber: true })} error={errors.creditDays?.message} />
          <FormSelect label="Incoterm *" options={incotermOptions} {...register('incoterm')} error={errors.incoterm?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder="Document complete B2B details: contract assumptions, order lifecycle, SLA expectations, compliance notes, and escalation terms..."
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

export default AddB2BSupplierProductPage;
