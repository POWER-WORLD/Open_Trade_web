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
import { CategoryFormConfig, FormSection } from '@/config/modules/servicesmanagement/subcategoryFields';
import { PageHeader } from '@/components/common/PageHeader';
import { cn } from '@/lib/utils';
import { serviceEntryFields, getServiceTypeConfig } from '@/config/modules/servicesmanagement/servicesentryfields';

const ButtonAny: any = Button as any;
const RichTextEditorAny: any = RichTextEditor as any;

interface DynamicServiceCategoryFormProps {
  sellerType?: string;
  sellerSubType?: string;
  service_category_id?: string;
  service_subcategory_id?: string;
  editPayload?: any;
  config: CategoryFormConfig;
}

// Helper to convert snake_case to readable text
const toReadableLabel = (value = ''): string => {
  return value
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Dynamically construct a Zod validation schema based on config fields
const buildZodSchema = (sections: FormSection[]) => {
  const shape: Record<string, any> = {};

  shape.serviceName = z.string().min(3, 'Service name must be at least 3 characters');
  shape.description = z.string().min(15, 'Description must be at least 15 characters');

  sections.forEach((section) => {
    section.fields.forEach((field) => {
      const name = field.name;
      if (name === 'serviceName' || name === 'description') {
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

// Legacy inference logic to detect service type from edit payload
const inferServiceType = (payload: any, underProducts: string[]) => {
  if (payload?.productType && underProducts.includes(payload.productType)) {
    return payload.productType;
  }
  // Try matching based on custom unique attributes
  for (const serviceKey of underProducts) {
    const sConfig = serviceEntryFields[serviceKey];
    if (!sConfig) continue;
    const fields = sConfig.sections.flatMap((s) => s.fields);
    const hasMatch = fields.some(
      (f) =>
        f.name !== 'serviceName' &&
        f.name !== 'price' &&
        payload?.[f.name] !== undefined
    );
    if (hasMatch) {
      return serviceKey;
    }
  }
  return underProducts[0] || '';
};

export const DynamicServiceCategoryForm: React.FC<DynamicServiceCategoryFormProps> = ({
  sellerType,
  sellerSubType,
  service_category_id,
  service_subcategory_id,
  editPayload,
  config,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [selectedServiceType, setSelectedServiceType] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Map under_products list into local config entries
  const availableServices = useMemo(() => {
    return (config.under_products || []).map((key) => {
      const entryConfig = serviceEntryFields[key] || getServiceTypeConfig(key);
      return {
        key,
        label: entryConfig.label || toReadableLabel(key),
        sections: entryConfig.sections || [],
      };
    });
  }, [config.under_products]);

  // Set / Infer active service type on load or editPayload change
  useEffect(() => {
    if (config.under_products && config.under_products.length > 0) {
      const inferred = inferServiceType(editPayload, config.under_products);
      setSelectedServiceType(inferred);
    }
  }, [editPayload, config.under_products]);

  // Get active fields/sections for the currently selected service type
  const activeSections = useMemo(() => {
    if (!selectedServiceType) return [];
    const matched = availableServices.find((p) => p.key === selectedServiceType);
    return matched ? matched.sections : [];
  }, [selectedServiceType, availableServices]);

  // Memoize Zod Schema so it doesn't rebuild on every render
  const schema = useMemo(() => buildZodSchema(activeSections), [activeSections]);

  // Compute default values based on active sections
  const defaultValues = useMemo(() => {
    const defaults: Record<string, any> = {
      description: '',
      serviceName: '',
    };

    activeSections.forEach((section) => {
      section.fields.forEach((field) => {
        if (field.name === 'serviceName' || field.name === 'description') return;
        defaults[field.name] =
          field.defaultValue !== undefined
            ? field.defaultValue
            : field.type === 'number'
            ? 0
            : '';
      });
    });

    return defaults;
  }, [activeSections]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const { images, handleImagesChange, getImagePayload } = useProductImages(editPayload?.service_images || editPayload?.images, 'service_images');

  // Fill in values if editPayload is provided (edit mode)
  useEffect(() => {
    if (editPayload) {
      const dataToReset: Record<string, any> = {};
      Object.keys(defaultValues).forEach((key) => {
        if (editPayload[key] !== undefined && editPayload[key] !== null) {
          dataToReset[key] = editPayload[key];
        }
      });
      if (editPayload.service_name || editPayload.serviceName) dataToReset.serviceName = editPayload.service_name || editPayload.serviceName;
      if (editPayload.service_description || editPayload.description) dataToReset.description = editPayload.service_description || editPayload.description;
      if (editPayload.productType) dataToReset.productType = editPayload.productType;

      reset(dataToReset);
    }
  }, [editPayload, defaultValues, reset]);

  // Reset form cleanly if service type is manually changed and not in edit mode
  useEffect(() => {
    if (!editPayload) {
      reset(defaultValues);
    }
  }, [selectedServiceType, defaultValues, reset, editPayload]);

  // Search filter matching service types
  const filteredServices = useMemo(() => {
    if (!searchQuery) return availableServices;
    return availableServices.filter(
      (p) =>
        p.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.key.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [availableServices, searchQuery]);

  const onSubmit = async (data: any) => {
    setSubmitting(true);

    try {
      const resolvedCategory = service_category_id || sellerType || '';
      const resolvedSubcategory = service_subcategory_id || sellerSubType || '';
      const payload = {
        sellerType: resolvedCategory,
        sellerSubType: resolvedSubcategory,
        service_category_id: resolvedCategory,
        service_subcategory_id: resolvedSubcategory,
        service_name: data.serviceName,
        service_description: data.description,
        productType: selectedServiceType, // Keep attribute field name as productType for backend alignment
        ...data,
        ...getImagePayload(),
      };

      await (window as any).__submitSellerService?.(payload);
      toast.success('Service saved successfully');
      reset();
    } catch (error) {
      toast.error('Failed to save service');
      console.error('[DynamicServiceCategoryForm] Service save failed:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalid = () => {
    toast.error('Please fill all required fields correctly');
  };

  const selectedServiceLabel = useMemo(() => {
    const match = availableServices.find((p) => p.key === selectedServiceType);
    return match ? match.label : toReadableLabel(selectedServiceType);
  }, [selectedServiceType, availableServices]);

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="max-w-7xl mx-auto py-6 space-y-6">
      {/* Header bar */}
      <PageHeader
        title={config.title}
        subtitle={config.subtitle}
        variant="simple"
        breadcrumbs={[
          { label: 'Home', href: '/seller' },
          { label: 'Services', href: '/seller/services' },
          { label: config.title },
        ]}
        actions={
          <>
            <ButtonAny type="button" variant="outline" onClick={() => window.history.back()}>
              Cancel
            </ButtonAny>
            <ButtonAny type="submit" disabled={submitting || !selectedServiceType}>
              {submitting ? 'Saving...' : 'Save Service'}
            </ButtonAny>
          </>
        }
      />

      {/* Dynamic Service Search & Selection Section */}
      <div className="bg-white border rounded-lg p-6 shadow-sm space-y-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              Select Service Type
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Choose the specific service type under this subcategory to load custom fields.
            </p>
          </div>

          {selectedServiceType && (
            <div className="flex items-center gap-2">
              <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-full font-medium border border-indigo-100 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" />
                Active: {selectedServiceLabel}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedServiceType('');
                  setSearchQuery('');
                }}
                className="text-xs text-red-600 hover:text-red-700 transition font-medium underline flex items-center gap-1"
              >
                Change Type
              </button>
            </div>
          )}
        </div>

        {!selectedServiceType ? (
          <div className="space-y-4">
            {/* Search Input */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <svg className="h-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </span>
              <input
                type="text"
                placeholder="Search service types (e.g. plumbing, electrical, bookkeeping)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="block w-full pl-10 pr-4 py-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition placeholder-gray-400 bg-gray-50/50"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* Matching Options Grid */}
            {filteredServices.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {filteredServices.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => {
                      setSelectedServiceType(p.key);
                      toast.success(`Loaded fields for ${p.label}`);
                    }}
                    className="flex items-center justify-between p-4 bg-white border border-gray-200 hover:border-indigo-400 hover:bg-indigo-50/20 rounded-xl transition text-left group shadow-sm hover:shadow-md cursor-pointer"
                  >
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900 group-hover:text-indigo-600 transition">
                        {p.label}
                      </h4>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {p.sections.length} field sections
                      </p>
                    </div>
                    <svg className="w-4 h-4 text-gray-400 group-hover:text-indigo-500 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                <p className="text-sm text-gray-500">No matching types found</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-indigo-600 hover:text-indigo-700 mt-1 font-medium underline"
                >
                  Clear search query
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-emerald-50/50 border border-emerald-100 rounded-lg p-3 text-xs text-emerald-800 flex items-center gap-2">
            <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>You have selected <strong>{selectedServiceLabel}</strong>. Custom attributes for this type are loaded below.</span>
          </div>
        )}
      </div>

      {/* Render sections only when a type is active */}
      {selectedServiceType ? (
        <>
          {/* Form Sections */}
          {activeSections.map((section, sIndex) => (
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
                        onChange={(event: any) =>
                          setValue(field.name, event.target.value, {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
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
                            'w-full border rounded-lg transition-all duration-200 py-2.5 text-sm px-4 focus:outline-none focus:ring-2 focus:border-transparent text-gray-900 placeholder:text-gray-400 focus:ring-blue-500',
                            errors[field.name]
                              ? 'border-red-500 focus:ring-red-500'
                              : 'border-gray-300 focus:ring-blue-500'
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
                      {...register(
                        field.name,
                        field.type === 'number' ? { valueAsNumber: true } : {}
                      )}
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
              onChange={(value: string) =>
                setValue('description', value, { shouldDirty: true, shouldValidate: true })
              }
              minHeight={170}
              placeholder="Document complete service details..."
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
              Service Images
            </h2>
            <ProductImagesField value={images} onChange={handleImagesChange} />
          </div>
        </>
      ) : (
        <div className="bg-white border rounded-lg p-12 text-center shadow-sm space-y-4">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-2">
            <svg className="w-8 h-8 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900">Select a Service Type to Continue</h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            Before we can display the custom fields for your service, you must select the matching service type from the search list above.
          </p>
        </div>
      )}

      {isDirty && (
        <div className="fixed bottom-6 right-6 bg-white border border-yellow-200 shadow-lg rounded-lg p-3 z-50">
          <p className="text-sm text-gray-700">You have unsaved changes</p>
        </div>
      )}
    </form>
  );
};

export default DynamicServiceCategoryForm;
