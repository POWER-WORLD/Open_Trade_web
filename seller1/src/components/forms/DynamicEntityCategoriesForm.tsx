'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'react-hot-toast';
import { useForm, type FieldErrors } from 'react-hook-form';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { ProductImagesField } from '@/components/ui/product-images-field';
import { useProductImages } from '@/hooks/useProductImages';
import { PageHeader } from '@/components/common/PageHeader';
import { cn } from '@/lib/utils';
import { normalizeRequiredCategories, normalizeSubcategories } from '@/lib/taxonomy';

export interface EntityFormFieldDef {
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'textarea';
  required?: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  defaultValue?: string | number;
  valueAsNumber?: boolean;
}

export interface EntityFormSection {
  title: string;
  fields: EntityFormFieldDef[];
}

export interface EntityCategoriesFormConfig {
  id: string;
  title: string;
  subtitle: string;
  under_products: string[];
}

export interface EntityTypeEntryConfig {
  label?: string;
  sections?: EntityFormSection[];
}

interface DynamicEntityCategoriesFormProps {
  entityKind: 'product' | 'service';
  categories?: string[];
  subcategories?: string[];
  editPayload?: Record<string, any>;
  config: EntityCategoriesFormConfig;
  entryFieldsMap: Record<string, EntityTypeEntryConfig>;
  getEntryTypeConfig: (key: string) => EntityTypeEntryConfig;
}

const toReadableLabel = (value = ''): string =>
  value
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const buildZodSchema = (
  sections: EntityFormSection[],
  primaryNameField: 'productName' | 'serviceName',
  primaryLabel: string,
  isService: boolean
) => {
  const shape: Record<string, z.ZodTypeAny> = {
    [primaryNameField]: z.string().trim().min(3, `${primaryLabel} must be at least 3 characters`),
    description: z.string().trim().min(15, 'Description must be at least 15 characters'),
  };

  if (isService) {
    shape.service_status = z.enum(['active', 'inactive']).optional();
    shape.service_visibility = z.enum(['public', 'private']).optional();
  }

  sections.forEach((section) => {
    section.fields.forEach((field) => {
      const name = field.name;
      if (name === primaryNameField || name === 'description') {
        return;
      }

      if (field.type === 'number') {
        const minValue = typeof field.defaultValue === 'number' ? field.defaultValue : 0;
        const baseNum = z.number({
          required_error: `${field.label.replace(/\s*\*$/, '')} is required`,
          invalid_type_error: `${field.label.replace(/\s*\*$/, '')} must be a valid number`,
        }).min(minValue, `${field.label.replace(/\s*\*$/, '')} cannot be less than ${minValue}`);

        shape[name] = z.preprocess(
          (val) => {
            if (val === '' || val === null || val === undefined) return undefined;
            const parsed = Number(val);
            return Number.isNaN(parsed) ? undefined : parsed;
          },
          field.required ? baseNum : baseNum.optional()
        );
      } else {
        shape[name] = field.required
          ? z.string().trim().min(1, `${field.label.replace(/\s*\*$/, '')} is required`)
          : z.string().optional();
      }
    });
  });

  return z.object(shape);
};

const inferEntityType = (
  payload: Record<string, any> | undefined,
  underItems: string[],
  entryFieldsMap: Record<string, EntityTypeEntryConfig>,
  ignoredFields: string[]
): string => {
  if (payload?.productType && underItems.includes(payload.productType)) {
    return payload.productType;
  }

  for (const key of underItems) {
    const config = entryFieldsMap[key];
    if (!config?.sections) continue;
    const fields = config.sections.flatMap((s) => s.fields);
    const hasMatch = fields.some(
      (f) => !ignoredFields.includes(f.name) && payload?.[f.name] !== undefined
    );
    if (hasMatch) {
      return key;
    }
  }

  return underItems[0] || '';
};

/**
 * Shared dynamic taxonomy-driven form used by both Product and Service management flows.
 */
export const DynamicEntityCategoriesForm: React.FC<DynamicEntityCategoriesFormProps> = ({
  entityKind,
  categories,
  subcategories,
  editPayload,
  config,
  entryFieldsMap,
  getEntryTypeConfig,
}) => {
  const isService = entityKind === 'service';
  const primaryNameField = isService ? 'serviceName' : 'productName';
  const primaryLabel = isService ? 'Service name' : 'Product name';
  const imageFieldName = isService ? 'service_images' : 'product_images';
  const entityNoun = isService ? 'Service' : 'Product';
  const listRoute = isService ? '/seller/services' : '/seller/products';
  const moduleLabel = isService ? 'Service Management' : 'Product Management';

  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [selectedType, setSelectedType] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [formFeedback, setFormFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const availableTypes = useMemo(() => {
    return (config.under_products || []).map((key) => {
      const entryConfig = entryFieldsMap[key] || getEntryTypeConfig(key);
      return {
        key,
        label: entryConfig.label || toReadableLabel(key),
        sections: entryConfig.sections || [],
      };
    });
  }, [config.under_products, entryFieldsMap, getEntryTypeConfig]);

  useEffect(() => {
    if (config.under_products && config.under_products.length > 0) {
      const ignored = isService ? ['serviceName', 'price'] : ['productName', 'brand'];
      const inferred = inferEntityType(editPayload, config.under_products, entryFieldsMap, ignored);
      setSelectedType(inferred);
    }
  }, [editPayload, config.under_products, entryFieldsMap, isService]);

  const activeSections = useMemo(() => {
    if (!selectedType) return [];
    const matched = availableTypes.find((item) => item.key === selectedType);
    return matched ? matched.sections : [];
  }, [selectedType, availableTypes]);

  const schema = useMemo(
    () => buildZodSchema(activeSections, primaryNameField, primaryLabel, isService),
    [activeSections, primaryNameField, primaryLabel, isService]
  );

  const defaultValues = useMemo(() => {
    const defaults: Record<string, any> = {
      description: '',
      [primaryNameField]: '',
      ...(isService ? { service_status: 'active', service_visibility: 'public' } : {}),
    };

    activeSections.forEach((section) => {
      section.fields.forEach((field) => {
        if (field.name === primaryNameField || field.name === 'description') return;
        defaults[field.name] =
          field.defaultValue !== undefined
            ? field.defaultValue
            : field.type === 'number'
            ? undefined
            : '';
      });
    });

    return defaults;
  }, [activeSections, primaryNameField, isService]);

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

  const initialImages = isService
    ? editPayload?.service_images || editPayload?.images
    : editPayload?.product_images || editPayload?.images;

  const { images, handleImagesChange, getImagePayload, resetImages } = useProductImages(
    initialImages,
    imageFieldName
  );

  useEffect(() => {
    if (editPayload) {
      const dataToReset: Record<string, any> = {};
      Object.keys(defaultValues).forEach((key) => {
        if (editPayload[key] !== undefined && editPayload[key] !== null) {
          dataToReset[key] = editPayload[key];
        }
      });

      const resolvedName = isService
        ? editPayload.service_name || editPayload.serviceName
        : editPayload.product_name || editPayload.productName;
      const resolvedDesc = isService
        ? editPayload.service_description || editPayload.description
        : editPayload.product_description || editPayload.description;

      if (resolvedName) dataToReset[primaryNameField] = resolvedName;
      if (resolvedDesc) dataToReset.description = resolvedDesc;
      if (editPayload.productType) dataToReset.productType = editPayload.productType;
      if (isService) {
        dataToReset.service_status = editPayload.service_status === 'inactive' ? 'inactive' : 'active';
        dataToReset.service_visibility = editPayload.service_visibility === 'private' ? 'private' : 'public';
      }

      reset({ ...defaultValues, ...dataToReset });
    }
  }, [editPayload, defaultValues, reset, isService, primaryNameField]);

  useEffect(() => {
    if (!editPayload) {
      reset(defaultValues);
    }
  }, [selectedType, defaultValues, reset, editPayload]);

  const filteredTypes = useMemo(() => {
    if (!searchQuery) return availableTypes;
    const query = searchQuery.toLowerCase();
    return availableTypes.filter(
      (item) => item.label.toLowerCase().includes(query) || item.key.toLowerCase().includes(query)
    );
  }, [availableTypes, searchQuery]);

  const onSubmit = async (data: Record<string, any>) => {
    setSubmitting(true);
    setFormFeedback(null);

    try {
      const normalizedCategories = normalizeRequiredCategories(
        categories,
        isService ? ['general_service'] : ['general']
      );
      const normalizedSubcategories = normalizeSubcategories(subcategories);

      const payload = isService
        ? {
            categories: normalizedCategories,
            subcategories: normalizedSubcategories,
            productType: selectedType,
            service_name: String(data.serviceName || '').trim(),
            service_description: String(data.description || '').trim(),
            service_price: Number(data.service_price ?? data.price ?? 0),
            service_status: data.service_status === 'inactive' ? 'inactive' : 'active',
            service_visibility: data.service_visibility === 'private' ? 'private' : 'public',
            location: String(data.location || data.serviceCoverage || '').trim(),
            ...data,
            ...getImagePayload(),
          }
        : {
            categories: normalizedCategories,
            subcategories: normalizedSubcategories,
            productType: selectedType,
            product_name: String(data.productName || '').trim(),
            product_description: String(data.description || '').trim(),
            ...data,
            ...getImagePayload(),
          };

      const submitHandler = isService
        ? (window as any).__submitSellerService
        : (window as any).__submitSellerProduct;

      if (typeof submitHandler !== 'function') {
        throw new Error(`${entityNoun} submission handler is not ready. Please reload and try again.`);
      }

      await submitHandler(payload);
      const successMsg = `${entityNoun} saved successfully`;
      setFormFeedback({ type: 'success', message: successMsg });
      toast.success(successMsg);
      reset(defaultValues, { keepDirty: false, keepValues: false });
      resetImages();
      router.push(listRoute);
    } catch (error: any) {
      const apiValidationErrors = Array.isArray(error?.payload?.errors)
        ? error.payload.errors.map((e: any) => e?.message).filter(Boolean).join('; ')
        : '';
      const errorMsg = apiValidationErrors || error?.message || `Failed to save ${entityNoun.toLowerCase()}`;
      setFormFeedback({ type: 'error', message: errorMsg });
      toast.error(errorMsg);
      console.error(`[DynamicEntityCategoriesForm] ${entityNoun} save failed:`, error);
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalid = (formErrors: FieldErrors<Record<string, any>>) => {
    const entries = Object.entries(formErrors);
    const messages = entries
      .map(([, err]) =>
        err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
          ? err.message
          : ''
      )
      .filter(Boolean);
    const summary = messages.length > 0
      ? messages.join(' • ')
      : 'Please fill all required fields correctly.';

    setFormFeedback({ type: 'error', message: summary });
    toast.error(messages[0] || 'Please fill all required fields correctly');

    const firstFieldKey = entries[0]?.[0];
    if (firstFieldKey && typeof document !== 'undefined') {
      const target = document.querySelector(`[name="${firstFieldKey}"]`) as HTMLElement | null;
      target?.focus();
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const selectedLabel = useMemo(() => {
    const match = availableTypes.find((item) => item.key === selectedType);
    return match ? match.label : toReadableLabel(selectedType);
  }, [selectedType, availableTypes]);

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="mx-auto max-w-7xl space-y-6 py-6">
      <PageHeader
        title={config.title}
        subtitle={config.subtitle}
        variant="simple"
        breadcrumbs={
          editPayload
            ? [
                { label: 'Catalog' },
                { label: moduleLabel, href: listRoute },
                { label: `Edit ${entityNoun}` },
              ]
            : undefined
        }
        actions={
          <>
            <Button asChild type="button" variant="outline" size="sm" className="rounded-xl">
              <Link href={listRoute}>Cancel</Link>
            </Button>
            <Button type="submit" size="sm" className="rounded-xl" disabled={submitting || !selectedType}>
              {submitting ? 'Saving...' : `Save ${entityNoun}`}
            </Button>
          </>
        }
      />

      {formFeedback && (
        <div
          role={formFeedback.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium',
            formFeedback.type === 'error'
              ? 'border-destructive/40 bg-destructive/10 text-destructive'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900'
          )}
        >
          {formFeedback.type === 'error' ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{formFeedback.message}</span>
        </div>
      )}

      {/* Type Search & Selection Section */}
      <div className="relative overflow-hidden rounded-xl border border-border bg-card p-6 shadow-sm">
        <div
          className={cn(
            'absolute left-0 top-0 h-1.5 w-full bg-gradient-to-r',
            isService
              ? 'from-emerald-500 via-teal-500 to-cyan-500'
              : 'from-blue-500 via-indigo-500 to-violet-500'
          )}
          aria-hidden="true"
        />

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <Search className="h-5 w-5 text-primary" aria-hidden="true" />
              Select {entityNoun} Type
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Choose the specific type under these subcategories to load custom fields.
            </p>
          </div>

          {selectedType && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                Active: {selectedLabel}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedType('');
                  setSearchQuery('');
                }}
                className="text-xs font-medium text-destructive underline transition hover:text-destructive/80"
              >
                Change Type
              </button>
            </div>
          )}
        </div>

        <div className="mt-5">
          {!selectedType ? (
            <div className="space-y-4">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label={`Search ${entityNoun.toLowerCase()} types`}
                  placeholder={
                    isService
                      ? 'Search service types (e.g. plumbing, design, tutoring)...'
                      : 'Search product types (e.g. shoes, mobile, milk)...'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="block w-full rounded-lg border border-input bg-muted/40 py-3 pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground transition focus:border-ring focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search query"
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {filteredTypes.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {filteredTypes.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setSelectedType(item.key);
                        toast.success(`Loaded fields for ${item.label}`);
                      }}
                      className="group flex cursor-pointer items-center justify-between rounded-xl border border-border bg-card p-4 text-left shadow-sm transition hover:border-primary/50 hover:bg-primary/5 hover:shadow-md"
                    >
                      <div>
                        <h3 className="text-sm font-semibold text-foreground transition group-hover:text-primary">
                          {item.label}
                        </h3>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {item.sections.length} field sections
                        </p>
                      </div>
                      <ChevronRight
                        className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-1 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border bg-muted/40 py-6 text-center">
                  <p className="text-sm text-muted-foreground">No matching types found</p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="mt-1 text-xs font-medium text-primary underline hover:text-primary/80"
                  >
                    Clear search query
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                Selected <strong>{selectedLabel}</strong>. Custom attributes for this type are
                loaded below.
              </span>
            </div>
          )}
        </div>
      </div>

      {selectedType ? (
        <>
          {activeSections.map((section, sIndex) => (
            <div
              key={`${section.title}-${sIndex}`}
              className="space-y-6 rounded-xl border border-border bg-card p-6 shadow-sm"
            >
              <h2 className="text-lg font-semibold text-foreground">{section.title}</h2>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {section.fields.map((field) => {
                  if (field.name === 'description') return null;

                  if (field.type === 'select') {
                    return (
                      <FormSelect
                        key={field.name}
                        name={field.name}
                        label={field.label}
                        options={field.options || []}
                        value={watch(field.name) || ''}
                        onChange={(event) =>
                          setValue(field.name, event.target.value, {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                        error={errors[field.name]?.message as string | undefined}
                      />
                    );
                  }

                  if (field.type === 'textarea') {
                    const textareaId = `field-${field.name}`;
                    const fieldError = errors[field.name]?.message as string | undefined;
                    return (
                      <div key={field.name} className="w-full md:col-span-2">
                        <label
                          htmlFor={textareaId}
                          className="mb-1.5 block text-sm font-medium text-foreground"
                        >
                          {field.label}
                        </label>
                        <textarea
                          id={textareaId}
                          rows={4}
                          aria-invalid={Boolean(fieldError)}
                          className={cn(
                            'w-full rounded-lg border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-2',
                            fieldError
                              ? 'border-destructive focus:ring-destructive'
                              : 'border-input focus:ring-ring'
                          )}
                          placeholder={field.placeholder || ''}
                          {...register(field.name)}
                        />
                        {fieldError && (
                          <p className="mt-1.5 text-xs text-destructive" role="alert">
                            {fieldError}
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
                      placeholder={field.placeholder}
                      {...register(
                        field.name,
                        field.type === 'number' ? { valueAsNumber: true } : {}
                      )}
                      error={errors[field.name]?.message as string | undefined}
                    />
                  );
                })}
              </div>
            </div>
          ))}

          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-1 text-lg font-semibold text-foreground">Detailed Description *</h2>
            <p className="mb-3 text-xs text-muted-foreground">Minimum 15 characters required.</p>
            <RichTextEditor
              value={watch('description') || ''}
              onChange={(value: string) =>
                setValue('description', value, { shouldDirty: true, shouldValidate: true })
              }
              minHeight={170}
              placeholder={`Document complete ${entityNoun.toLowerCase()} details (minimum 15 characters)...`}
              error={errors.description?.message as string | undefined}
            />
          </div>

          {isService && (
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Live Booking &amp; Visibility</h2>
                <p className="text-xs text-muted-foreground">
                  Control whether buyers can book this service immediately on the storefront.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <FormSelect
                  name="service_status"
                  label="Live Booking Availability *"
                  options={[
                    { value: 'active', label: 'Active — Taking Live Bookings' },
                    { value: 'inactive', label: 'Inactive — Paused' },
                  ]}
                  value={watch('service_status') || 'active'}
                  onChange={(event) =>
                    setValue('service_status', event.target.value, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                />
                <FormSelect
                  name="service_visibility"
                  label="Catalog Visibility *"
                  options={[
                    { value: 'public', label: 'Public — Listed in Marketplace' },
                    { value: 'private', label: 'Private — Direct Link Only' },
                  ]}
                  value={watch('service_visibility') || 'public'}
                  onChange={(event) =>
                    setValue('service_visibility', event.target.value, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                />
              </div>
            </div>
          )}

          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-foreground">{entityNoun} Images</h2>
            <ProductImagesField
              label={`${entityNoun} Images`}
              value={images}
              onChange={handleImagesChange}
            />
          </div>
        </>
      ) : (
        <div className="space-y-4 rounded-xl border border-border bg-card p-12 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <AlertTriangle className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Select a {entityNoun} Type to Continue
          </h3>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            Before displaying custom fields for your listing, select the matching{' '}
            {entityNoun.toLowerCase()} type from the list above.
          </p>
        </div>
      )}

      {isDirty && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-40 rounded-xl border border-amber-300 bg-card px-4 py-2.5 text-sm font-medium text-foreground shadow-lg"
        >
          You have unsaved changes
        </div>
      )}
    </form>
  );
};

export default DynamicEntityCategoriesForm;

