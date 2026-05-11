"use client";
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
const FormInputAny: any = FormInput as any;
const FormSelectAny: any = FormSelect as any;
const RichTextEditorAny: any = RichTextEditor as any;
const ProductImagesFieldAny: any = ProductImagesField as any;

const booksProductSchema = z.object({
  productName: z.string().min(3, 'Product name must be at least 3 characters'),
  booksCategory: z.string().min(1, 'Please select category'),
  productType: z.string().min(1, 'Please select product type'),
  authorOrBrand: z.string().min(2, 'Author/brand is required'),
  publisher: z.string().min(2, 'Publisher is required'),
  language: z.string().min(2, 'Language is required'),
  isbnOrCode: z.string().min(4, 'ISBN/code is required'),
  edition: z.string().min(1, 'Edition is required'),
  formatType: z.string().min(1, 'Please select format type'),
  pagesOrSize: z.string().min(1, 'Pages/size details are required'),
  ageGroup: z.string().min(1, 'Please select age group'),
  mrp: z.number().min(1, 'MRP must be greater than 0').optional(),
  sellingPrice: z.number().min(1, 'Selling price must be greater than 0').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  description: z.string().min(15, 'Description must be at least 15 characters')
});

const booksCategoryOptions = [
  { value: 'books', label: 'Books' },
  { value: 'notebooks', label: 'Notebooks' },
  { value: 'office_stationery', label: 'Office Stationery' },
  { value: 'school_supplies', label: 'School Supplies' },
  { value: 'art_craft', label: 'Art & Craft Supplies' },
  { value: 'exam_preparation', label: 'Exam Preparation Material' }
];

const productTypeOptions = [
  { value: 'textbook', label: 'Textbook' },
  { value: 'novel', label: 'Novel' },
  { value: 'reference', label: 'Reference Book' },
  { value: 'children_book', label: 'Children Book' },
  { value: 'planner', label: 'Planner/Diary' },
  { value: 'stationery_kit', label: 'Stationery Kit' }
];

const formatTypeOptions = [
  { value: 'paperback', label: 'Paperback' },
  { value: 'hardcover', label: 'Hardcover' },
  { value: 'spiral', label: 'Spiral Bound' },
  { value: 'loose_pack', label: 'Loose Pack' },
  { value: 'box_set', label: 'Box Set' }
];

const ageGroupOptions = [
  { value: 'kids', label: 'Kids' },
  { value: 'teen', label: 'Teen' },
  { value: 'adult', label: 'Adult' },
  { value: 'all_age', label: 'All Age Groups' }
];

const AddBooksProductPage = ({ editPayload }: { editPayload?: any }) => {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(booksProductSchema),
    defaultValues: {
      booksCategory: '',
      productType: '',
      formatType: '',
      ageGroup: '',
      description: ''
    }
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType: 'individual_retail',
        sellerSubType: 'books',
        ...data,
        ...getImagePayload()
      };

      await (window as any).__submitSellerProduct?.(payload);
      console.log('Books Product Payload:', payload);
      toast.success('Books & stationery product added successfully');
      reset();
    } catch (error: any) {
      toast.error('Failed to add books product');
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
          <h1 className="text-2xl font-bold text-gray-900">Add Books & Stationery Product</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seller Type: Individual Retail • Subcategory: Books &amp; Stationery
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
        <h2 className="text-lg font-semibold text-gray-900">Basic Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInputAny label="Product Name *" {...register('productName')} error={errors.productName?.message} />
          <FormInputAny label="Author / Brand *" {...register('authorOrBrand')} error={errors.authorOrBrand?.message} />
          <FormSelectAny label="Category *" options={booksCategoryOptions} {...register('booksCategory')} error={errors.booksCategory?.message} />
          <FormSelectAny label="Product Type *" options={productTypeOptions} {...register('productType')} error={errors.productType?.message} />
        </div>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 mt-5">
        <h2 className="text-lg font-semibold text-gray-900">Book / Stationery Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInputAny label="Publisher *" {...register('publisher')} error={errors.publisher?.message} />
          <FormInputAny label="Language *" {...register('language')} error={errors.language?.message} />
          <FormInputAny label="ISBN / Product Code *" {...register('isbnOrCode')} error={errors.isbnOrCode?.message} />
          <FormInputAny label="Edition *" placeholder="e.g. 2nd Edition" {...register('edition')} error={errors.edition?.message} />
          <FormSelectAny label="Format Type *" options={formatTypeOptions} {...register('formatType')} error={errors.formatType?.message} />
          <FormInputAny label="Pages / Size *" placeholder="e.g. 320 pages / A4" {...register('pagesOrSize')} error={errors.pagesOrSize?.message} />
          <FormSelectAny label="Age Group *" options={ageGroupOptions} {...register('ageGroup')} error={errors.ageGroup?.message} />
        </div>
      </div>


      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={160}
          placeholder="Describe subject, highlights, quality, usage context, and key product details..."
        />
        {errors.description && <p className="mt-1.5 text-sm text-red-600">{String(errors.description.message)}</p>}
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm mt-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Product Images</h2>
        <ProductImagesFieldAny value={images} onChange={handleImagesChange} />
      </div>

      {isDirty && (
        <div className="fixed bottom-6 right-6 bg-white border border-yellow-200 shadow-lg rounded-lg p-3">
          <p className="text-sm text-gray-700">You have unsaved changes</p>
        </div>
      )}
    </form>
  );
};

export default AddBooksProductPage;
