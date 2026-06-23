import React, { useState, useEffect, useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { ProductImagesField } from '@/components/ui/product-images-field';
import { useProductImages } from '@/hooks/useProductImages';
import { CategoryFormConfig } from '@/config/modules/subcategoryFields';
import { PageHeader } from '@/components/common/PageHeader';
import { cn } from '@/lib/utils';

const ButtonAny: any = Button as any;
const RichTextEditorAny: any = RichTextEditor as any;

interface DynamicCategoryFormProps {
  sellerType: string;
  sellerSubType: string;
  isService?: boolean;
  editPayload?: any;
  config: CategoryFormConfig;
}

// Dynamically construct a Zod validation schema based on config fields
const buildZodSchema = (config: CategoryFormConfig, isService: boolean) => {
  const shape: Record<string, any> = {};

  const nameField = isService ? 'serviceName' : 'productName';
  shape[nameField] = z.string().min(3, `${isService ? 'Service' : 'Product'} name must be at least 3 characters`);
  shape.description = z.string().min(15, 'Description must be at least 15 characters');

  config.sections.forEach((section) => {
    section.fields.forEach((field) => {
      const name = field.name;
      if (name === 'productName' || name === 'serviceName' || name === 'description') {
        return;
      }

      if (field.type === 'number') {
        let validator = z.number();
        if (field.required) {
          validator = validator.min(field.defaultValue ?? 0, `${field.label} cannot be negative`);
        } else {
          validator = validator.optional() as any;
        }
        shape[name] = validator;
      } else {
        let validator = z.string();
        if (field.required) {
          validator = validator.min(1, `${field.label} is required`);
        } else {
          validator = validator.optional() as any;
        }
        shape[name] = validator;
      }
    });
  });

  return z.object(shape);
};

export const DynamicCategoryForm: React.FC<DynamicCategoryFormProps> = ({
  sellerType,
  sellerSubType,
  isService = false,
  editPayload,
  config,
}) => {
  const [submitting, setSubmitting] = useState(false);

  // Memoize Zod Schema so it doesn't rebuild on every render
  const schema = useMemo(() => buildZodSchema(config, isService), [config, isService]);

  // Compute default values
  const defaultValues = useMemo(() => {
    const defaults: Record<string, any> = {
      description: '',
    };
    const nameField = isService ? 'serviceName' : 'productName';
    defaults[nameField] = '';

    config.sections.forEach((section) => {
      section.fields.forEach((field) => {
        if (field.name === nameField || field.name === 'description') return;
        defaults[field.name] = field.defaultValue !== undefined ? field.defaultValue : (field.type === 'number' ? 0 : '');
      });
    });

    return defaults;
  }, [config, isService]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.images);

  // Fill in default values if editPayload is provided (edit mode)
  useEffect(() => {
    if (editPayload) {
      const dataToReset: Record<string, any> = {};
      Object.keys(defaultValues).forEach((key) => {
        if (editPayload[key] !== undefined && editPayload[key] !== null) {
          dataToReset[key] = editPayload[key];
        }
      });
      // also copy direct fields
      if (editPayload.productName) dataToReset.productName = editPayload.productName;
      if (editPayload.serviceName) dataToReset.serviceName = editPayload.serviceName;
      if (editPayload.description) dataToReset.description = editPayload.description;
      
      reset(dataToReset);
    }
  }, [editPayload, defaultValues, reset]);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const payload = {
        sellerType,
        sellerSubType,
        ...data,
        ...getImagePayload()
      };

      if (isService) {
        await (window as any).__submitSellerService?.(payload);
        toast.success('Service saved successfully');
      } else {
        await (window as any).__submitSellerProduct?.(payload);
        toast.success('Product saved successfully');
      }
      reset();
    } catch (error) {
      toast.error(`Failed to save ${isService ? 'service' : 'product'}`);
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalid = () => {
    toast.error('Please fill all required fields correctly');
  };

  const nameField = isService ? 'serviceName' : 'productName';

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="max-w-7xl mx-auto py-6 space-y-6">
      {/* Header bar */}
      <PageHeader
        title={config.title}
        subtitle={config.subtitle}
        variant="simple"
        breadcrumbs={[
          { label: 'Home', href: '/seller' },
          { label: isService ? 'Services' : 'Products', href: isService ? '/seller/services' : '/seller/products' },
          { label: config.title }
        ]}
        actions={
          <>
            <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
              Cancel
            </ButtonAny>
            <ButtonAny type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : `Save ${isService ? 'Service' : 'Product'}`}
            </ButtonAny>
          </>
        }
      />

      {/* Sections rendering */}
      {config.sections.map((section, sIndex) => (
        <div key={sIndex} className="bg-white border rounded-lg p-6 shadow-sm space-y-6">
          <h2 className="text-lg font-semibold text-gray-900">{section.title}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {section.fields.map((field) => {
              if (field.name === 'description') return null;

              if (field.type === 'select') {
                return (
                  <FormSelect
                    key={field.name}
                    label={field.label}
                    options={field.options || []}
                    value={watch(field.name) || ''}
                    onChange={(event: any) => setValue(field.name, event.target.value, { shouldDirty: true, shouldValidate: true })}
                    error={errors[field.name]?.message as string}
                  />
                );
              }

              if (field.type === 'textarea') {
                return (
                  <div key={field.name} className="w-full md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      {field.label}
                    </label>
                    <textarea
                      rows={4}
                      className={cn(
                        "w-full border rounded-lg transition-all duration-200 py-2.5 text-sm px-4 focus:outline-none focus:ring-2 focus:border-transparent text-gray-900 placeholder:text-gray-400 focus:ring-blue-500",
                        errors[field.name] ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"
                      )}
                      placeholder={field.placeholder || ''}
                      {...register(field.name)}
                    />
                    {errors[field.name] && (
                      <p className="mt-1.5 text-xs text-red-600">
                        {errors[field.name]?.message as string}
                      </p>
                    )}
                  </div>
                );
              }

              return (
                <FormInput
                  key={field.name}
                  label={field.label}
                  type={field.type}
                  {...register(field.name, field.type === 'number' ? { valueAsNumber: true } : {})}
                  error={errors[field.name]?.message as string}
                />
              );
            })}
          </div>
        </div>
      ))}

      {/* Description section */}
      <div className="bg-white border rounded-lg p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Detailed Description</h2>
        <RichTextEditorAny
          value={watch('description') || ''}
          onChange={(value: string) => setValue('description', value, { shouldDirty: true, shouldValidate: true })}
          minHeight={170}
          placeholder={`Document complete ${isService ? 'service' : 'product'} details...`}
        />
        {errors.description && (
          <p className="mt-1.5 text-sm text-red-600">
            {errors.description.message as string}
          </p>
        )}
      </div>

      {/* Images section */}
      <div className="bg-white border rounded-lg p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {isService ? 'Service Images' : 'Product Images'}
        </h2>
        <ProductImagesField value={images} onChange={handleImagesChange} />
      </div>

      {isDirty && (
        <div className="fixed bottom-6 right-6 bg-white border border-yellow-200 shadow-lg rounded-lg p-3 z-50">
          <p className="text-sm text-gray-700">You have unsaved changes</p>
        </div>
      )}
    </form>
  );
};

export default DynamicCategoryForm;
