'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Mail,
  Phone,
  Plus,
  Sparkles,
  Store,
  Tag,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';
import { useToast } from '@/components/ui/use-toast';
import {
  categoriesOptions,
  spaceOptions,
  subcategoriesOptions,
} from '@/views/sellerloginragistration/Sellertypes';
import { cn } from '@/lib/utils';

interface BackendError {
  payload?: { errors: Array<{ message?: string }> };
  message?: string;
}

interface PasswordStrength {
  strength: number;
  label: string;
  color: string;
}

interface CategoryOption {
  value: string;
  label: string;
  description?: string;
}

interface RegistrationFormData {
  seller_full_name: string;
  seller_email: string;
  seller_phone_number?: string;
  seller_password: string;
  confirmPassword: string;
  shop_name: string;
  shop_type: 'goods' | 'services' | 'hybrid_seller';
  categories: string[];
  subcategories: string[];
}

const getBackendMessage = (error: BackendError | unknown): string => {
  const err = error as BackendError;
  const validationMessages = Array.isArray(err?.payload?.errors)
    ? err.payload.errors.map((item) => item?.message).filter(Boolean)
    : [];

  if (validationMessages.length > 0) {
    return validationMessages.join('\n');
  }

  const message = String(err?.message || '').toLowerCase();
  if (message.includes('phone already in use') || message.includes('phone already registered')) {
    return 'This phone number is already linked to another account. Please use a different number or login.';
  }

  if (message.includes('email already in use') || message.includes('email already registered')) {
    return 'This email is already linked to another account. Please use a different email or login.';
  }

  return err?.message || 'Registration failed';
};

const FAMOUS_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'ymail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'aol.com',
  'zoho.com',
  'zoho.in',
  'proton.me',
  'protonmail.com',
  'protonmail.ch',
  'yandex.com',
  'yandex.ru',
  'mail.com',
  'gmx.com',
  'gmx.net',
  'rediffmail.com',
  'fastmail.com',
  'hushmail.com',
]);

const registrationSchema = z
  .object({
    seller_full_name: z.string().min(2, 'Name must be at least 2 characters'),
    seller_email: z
      .string()
      .email('Invalid email address')
      .refine(
        (val) => {
          const domain = val.split('@')[1]?.toLowerCase().trim();
          return FAMOUS_EMAIL_DOMAINS.has(domain);
        },
        {
          message:
            'Only famous email providers (e.g. Gmail, Yahoo, Outlook) are allowed. Temporary domains are not permitted.',
        }
      ),
    seller_phone_number: z
      .string()
      .trim()
      .refine((value) => value === '' || value.length >= 10, 'Invalid phone number')
      .optional(),
    seller_password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain uppercase letter')
      .regex(/[a-z]/, 'Password must contain lowercase letter')
      .regex(/[0-9]/, 'Password must contain number')
      .regex(/[^A-Za-z0-9]/, 'Password must contain special character'),
    confirmPassword: z.string(),
    shop_name: z.string().min(2, 'Shop name is required'),
    shop_type: z.enum(['goods', 'services', 'hybrid_seller'], {
      required_error: 'Please select space type',
    }),
    categories: z.array(z.string()).min(1, 'Please select at least one category'),
    subcategories: z.array(z.string()).min(1, 'Please select at least one specialty'),
  })
  .refine((data) => data.seller_password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

const STEP_LABELS = ['Account', 'Space', 'Type', 'Categories', 'Specialties'];

export const SellerRegistrationForm: React.FC = () => {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [customCategories, setCustomCategories] = useState<CategoryOption[]>([]);
  const [customSpecialties, setCustomSpecialties] = useState<CategoryOption[]>([]);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [newSpecialtyInput, setNewSpecialtyInput] = useState('');

  const navigate = useNavigate();
  const { register: registerSeller } = useAuth();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    trigger,
    setValue,
  } = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationSchema),
    mode: 'onChange',
    defaultValues: {
      categories: [],
      subcategories: [],
    },
  });

  useEffect(() => {
    register('categories');
    register('subcategories');
  }, [register]);

  const password = watch('seller_password', '');
  const spaceType = watch('shop_type');

  const passwordStrength = useMemo((): PasswordStrength => {
    if (!password) return { strength: 0, label: '', color: '' };

    let strength = 0;
    if (password.length >= 8) strength += 1;
    if (/[A-Z]/.test(password)) strength += 1;
    if (/[a-z]/.test(password)) strength += 1;
    if (/[0-9]/.test(password)) strength += 1;
    if (/[^A-Za-z0-9]/.test(password)) strength += 1;

    if (strength <= 2) return { strength, label: 'Weak', color: 'bg-rose-500' };
    if (strength <= 4) return { strength, label: 'Medium', color: 'bg-amber-500' };
    return { strength, label: 'Strong', color: 'bg-emerald-600' };
  }, [password]);

  const baseCategories: CategoryOption[] = spaceType
    ? categoriesOptions[spaceType] ?? []
    : [];

  const availableCategories: CategoryOption[] = useMemo(() => {
    const map = new Map<string, CategoryOption>();
    baseCategories.forEach((item) => map.set(item.value, item));
    customCategories.forEach((item) => map.set(item.value, item));
    return Array.from(map.values());
  }, [baseCategories, customCategories]);

  const availableSpecialties: CategoryOption[] = useMemo(() => {
    if (selectedCategories.length === 0) return customSpecialties;

    const merged = selectedCategories.reduce((acc: CategoryOption[], categoryValue: string) => {
      const list =
        subcategoriesOptions[categoryValue as keyof typeof subcategoriesOptions] ?? [];
      return [...acc, ...list];
    }, []);

    const combined = [...merged, ...customSpecialties];
    return Array.from(new Map(combined.map((item) => [item.value, item])).values());
  }, [selectedCategories, customSpecialties]);

  const handleCategoryToggle = (categoryValue: string) => {
    const isSelected = selectedCategories.includes(categoryValue);
    const updated = isSelected
      ? selectedCategories.filter((category) => category !== categoryValue)
      : [...selectedCategories, categoryValue];

    setSelectedCategories(updated);
    setValue('categories', updated, { shouldValidate: true });

    const customSlugs = new Set(customSpecialties.map((s) => s.value));
    const validRemainingSpecialties = selectedSpecialties.filter((spec) => {
      if (customSlugs.has(spec)) return true;
      return updated.some((cat) => {
        const subList = subcategoriesOptions[cat as keyof typeof subcategoriesOptions] ?? [];
        return subList.some((sub) => sub.value === spec);
      });
    });

    setSelectedSpecialties(validRemainingSpecialties);
    setValue('subcategories', validRemainingSpecialties, { shouldValidate: true });
  };

  const handleSpecialtyToggle = (specialtyValue: string) => {
    const updated = selectedSpecialties.includes(specialtyValue)
      ? selectedSpecialties.filter((specialty) => specialty !== specialtyValue)
      : [...selectedSpecialties, specialtyValue];

    setSelectedSpecialties(updated);
    setValue('subcategories', updated, { shouldValidate: true });
  };

  const toSlug = (text: string): string =>
    text
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

  const handleAddCustomCategory = () => {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    if (trimmed.length < 2) {
      toast({
        title: 'Invalid Category Name',
        description: 'Category name must be at least 2 characters long.',
        variant: 'destructive',
      });
      return;
    }

    const slug = toSlug(trimmed);
    if (!slug) return;

    if (
      availableCategories.some(
        (c) => c.value === slug || c.label.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      toast({
        title: 'Category Already Exists',
        description: 'This category already exists in the list.',
        variant: 'destructive',
      });
      return;
    }

    const newOption: CategoryOption = { value: slug, label: trimmed };
    setCustomCategories((prev) => [...prev, newOption]);
    const updated = [...selectedCategories, slug];
    setSelectedCategories(updated);
    setValue('categories', updated, { shouldValidate: true });
    setNewCategoryInput('');
    toast({
      title: 'Custom Category Added',
      description: `"${trimmed}" was added and selected.`,
    });
  };

  const handleRemoveCustomCategory = (slug: string) => {
    setCustomCategories((prev) => prev.filter((c) => c.value !== slug));
    const updated = selectedCategories.filter((c) => c !== slug);
    setSelectedCategories(updated);
    setValue('categories', updated, { shouldValidate: true });
  };

  const handleAddCustomSpecialty = () => {
    const trimmed = newSpecialtyInput.trim();
    if (!trimmed) return;
    if (trimmed.length < 2) {
      toast({
        title: 'Invalid Specialty Name',
        description: 'Specialty name must be at least 2 characters long.',
        variant: 'destructive',
      });
      return;
    }

    const slug = toSlug(trimmed);
    if (!slug) return;

    if (
      availableSpecialties.some(
        (s) => s.value === slug || s.label.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      toast({
        title: 'Specialty Already Exists',
        description: 'This specialty already exists in the list.',
        variant: 'destructive',
      });
      return;
    }

    const newOption: CategoryOption = { value: slug, label: trimmed };
    setCustomSpecialties((prev) => [...prev, newOption]);
    const updated = [...selectedSpecialties, slug];
    setSelectedSpecialties(updated);
    setValue('subcategories', updated, { shouldValidate: true });
    setNewSpecialtyInput('');
    toast({
      title: 'Custom Specialty Added',
      description: `"${trimmed}" was added and selected.`,
    });
  };

  const handleRemoveCustomSpecialty = (slug: string) => {
    setCustomSpecialties((prev) => prev.filter((s) => s.value !== slug));
    const updated = selectedSpecialties.filter((s) => s !== slug);
    setSelectedSpecialties(updated);
    setValue('subcategories', updated, { shouldValidate: true });
  };

  const nextStep = async () => {
    let fieldsToValidate: (keyof RegistrationFormData)[] = [];

    if (step === 1) {
      fieldsToValidate = [
        'seller_full_name',
        'seller_email',
        'seller_phone_number',
        'seller_password',
        'confirmPassword',
      ];
    } else if (step === 2) {
      fieldsToValidate = ['shop_name'];
    } else if (step === 3) {
      fieldsToValidate = ['shop_type'];
      setSelectedCategories([]);
      setSelectedSpecialties([]);
      setValue('categories', []);
      setValue('subcategories', []);
    } else if (step === 4) {
      fieldsToValidate = ['categories'];
      if (selectedCategories.length === 0) {
        toast({
          title: 'Selection Required',
          description: 'Please select at least one category',
          variant: 'destructive',
        });
        return;
      }
    }

    const isValid = await trigger(fieldsToValidate);
    if (isValid) {
      setStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    setStep((prev) => prev - 1);
  };

  const onSubmit = async (data: RegistrationFormData) => {
    if (selectedSpecialties.length === 0) {
      toast({
        title: 'Selection Required',
        description: 'Please select at least one specialty',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await registerSeller({
        seller_full_name: data.seller_full_name,
        seller_email: data.seller_email,
        seller_phone_number: data.seller_phone_number?.trim() || undefined,
        seller_password: data.seller_password,
        shop_name: data.shop_name,
        shop_type: data.shop_type,
        categories: selectedCategories,
        subcategories: selectedSpecialties,
      });

      toast({
        title: 'Registration Successful!',
        description:
          typeof response?.message === 'string'
            ? response.message
            : 'Please check your email for the verification code.',
      });

      navigate('/seller/verify', {
        state: {
          email: data.seller_email,
        },
      });
    } catch (error) {
      toast({
        title: 'Registration Failed',
        description: getBackendMessage(error),
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Progress Indicator */}
      <nav aria-label="Registration steps" className="mb-8">
        <ol className="flex items-center justify-between">
          {STEP_LABELS.map((stepLabel, index) => {
            const stepNumber = index + 1;
            const isActive = stepNumber === step;
            const isCompleted = stepNumber < step;
            return (
              <li
                key={stepLabel}
                aria-current={isActive ? 'step' : undefined}
                className="flex flex-1 items-center last:flex-none"
              >
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition-colors sm:h-10 sm:w-10',
                      stepNumber <= step
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {stepNumber}
                  </div>
                  <span className="hidden text-[11px] font-medium text-muted-foreground sm:block">
                    {stepLabel}
                  </span>
                </div>
                {stepNumber < STEP_LABELS.length && (
                  <div
                    aria-hidden="true"
                    className={cn(
                      'mx-2 h-1 flex-1 rounded-full',
                      isCompleted ? 'bg-primary' : 'bg-muted'
                    )}
                  />
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {step === 1 && (
        <div className="space-y-4">
          <h2 className="mb-6 text-2xl font-bold text-foreground">Basic Information</h2>

          <FormInput
            label="Full Name"
            icon={User}
            {...register('seller_full_name')}
            autoComplete="name"
            error={errors.seller_full_name?.message}
            placeholder="Enter your full name"
          />

          <FormInput
            label="Email Address"
            type="email"
            icon={Mail}
            {...register('seller_email')}
            autoComplete="email"
            error={errors.seller_email?.message}
            placeholder="you@gmail.com"
          />

          <FormInput
            label="Phone Number (Optional)"
            type="tel"
            icon={Phone}
            {...register('seller_phone_number')}
            autoComplete="tel"
            error={errors.seller_phone_number?.message}
            placeholder="+91 98765 43210"
          />

          <FormInput
            label="Password"
            type="password"
            icon={Lock}
            {...register('seller_password')}
            autoComplete="new-password"
            error={errors.seller_password?.message}
            placeholder="••••••••"
          />

          {password && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn('h-full transition-all', passwordStrength.color)}
                    style={{ width: `${(passwordStrength.strength / 5) * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-foreground">{passwordStrength.label}</span>
              </div>
            </div>
          )}

          <FormInput
            label="Confirm Password"
            type="password"
            icon={Lock}
            {...register('confirmPassword')}
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            placeholder="••••••••"
          />
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h2 className="mb-6 text-2xl font-bold text-foreground">Business Information</h2>

          <FormInput
            label="Space Name"
            icon={Store}
            {...register('shop_name')}
            error={errors.shop_name?.message}
            placeholder="My Business Name"
          />

          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <p className="text-sm text-muted-foreground">
              Your space name is the brand identity for your business on our marketplace.
            </p>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h2 className="mb-6 text-2xl font-bold text-foreground">Business Type</h2>

          <div className="space-y-3" role="radiogroup" aria-label="Business Type">
            {spaceOptions.map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-center rounded-xl border-2 border-border bg-card p-4 transition-colors hover:border-primary/50"
              >
                <input
                  type="radio"
                  {...register('shop_type')}
                  value={option.value}
                  className="h-4 w-4 text-primary focus:ring-ring"
                />
                <div className="ml-3 flex-1">
                  <p className="font-medium text-foreground">{option.label}</p>
                  {'description' in option && option.description && (
                    <p className="text-sm text-muted-foreground">{String(option.description)}</p>
                  )}
                </div>
              </label>
            ))}
          </div>

          {errors.shop_type && (
            <p className="text-sm text-destructive" role="alert">
              {errors.shop_type.message}
            </p>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Select Categories</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose from available industry categories or add your own custom categories.
              </p>
            </div>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              {selectedCategories.length} selected
            </span>
          </div>

          <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
            <label
              htmlFor="custom-category-input"
              className="flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Can&apos;t find your category? Add a custom one:</span>
            </label>
            <div className="flex gap-2">
              <input
                id="custom-category-input"
                type="text"
                value={newCategoryInput}
                onChange={(e) => setNewCategoryInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomCategory();
                  }
                }}
                placeholder="Enter custom category (e.g. Handmade Woodcraft, Organic Spices)"
                className="flex-1 rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button type="button" onClick={handleAddCustomCategory} size="sm">
                <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Add
              </Button>
            </div>

            {customCategories.length > 0 && (
              <div className="pt-2">
                <span className="mb-2 block text-xs font-medium text-muted-foreground">
                  Custom Categories Added:
                </span>
                <div className="flex flex-wrap gap-2">
                  {customCategories.map((c) => (
                    <span
                      key={c.value}
                      className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-card px-3 py-1 text-xs font-semibold text-primary shadow-sm"
                    >
                      <Tag className="h-3 w-3 text-primary" aria-hidden="true" />
                      {c.label}
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomCategory(c.value)}
                        aria-label={`Remove category ${c.label}`}
                        className="ml-1 text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
            {availableCategories.map((category) => {
              const isChecked = selectedCategories.includes(category.value);
              const isCustom = customCategories.some((c) => c.value === category.value);
              return (
                <label
                  key={category.value}
                  className={cn(
                    'flex cursor-pointer items-center justify-between rounded-xl border-2 p-3.5 transition-all',
                    isChecked
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border hover:border-primary/40'
                  )}
                >
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleCategoryToggle(category.value)}
                      className="h-4 w-4 rounded border-input text-primary focus:ring-ring"
                    />
                    <span className="ml-3 text-sm font-medium text-foreground">{category.label}</span>
                  </div>
                  {isCustom && (
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                      Custom
                    </span>
                  )}
                </label>
              );
            })}
          </div>

          {errors.categories && (
            <p className="text-sm text-destructive" role="alert">
              {errors.categories.message}
            </p>
          )}
        </div>
      )}

      {step === 5 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">
                Select Specialties &amp; Subcategories
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Refine your store offering with specific specialties or add custom ones.
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              {selectedSpecialties.length} selected
            </span>
          </div>

          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <label
              htmlFor="custom-specialty-input"
              className="flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <Sparkles className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>Add custom specialty / subcategory:</span>
            </label>
            <div className="flex gap-2">
              <input
                id="custom-specialty-input"
                type="text"
                value={newSpecialtyInput}
                onChange={(e) => setNewSpecialtyInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomSpecialty();
                  }
                }}
                placeholder="Enter custom specialty (e.g. Bespoke Tailoring, Emergency Plumbing)"
                className="flex-1 rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <Button
                type="button"
                onClick={handleAddCustomSpecialty}
                size="sm"
                className="bg-emerald-700 text-white hover:bg-emerald-800"
              >
                <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Add
              </Button>
            </div>

            {customSpecialties.length > 0 && (
              <div className="pt-2">
                <span className="mb-2 block text-xs font-medium text-muted-foreground">
                  Custom Specialties Added:
                </span>
                <div className="flex flex-wrap gap-2">
                  {customSpecialties.map((s) => (
                    <span
                      key={s.value}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-card px-3 py-1 text-xs font-semibold text-emerald-800 shadow-sm"
                    >
                      <Tag className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                      {s.label}
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomSpecialty(s.value)}
                        aria-label={`Remove specialty ${s.label}`}
                        className="ml-1 text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
            {availableSpecialties.map((specialty) => {
              const isChecked = selectedSpecialties.includes(specialty.value);
              const isCustom = customSpecialties.some((s) => s.value === specialty.value);
              return (
                <label
                  key={specialty.value}
                  className={cn(
                    'flex cursor-pointer items-center justify-between rounded-xl border-2 p-3.5 transition-all',
                    isChecked
                      ? 'border-emerald-600 bg-emerald-50/40 shadow-sm'
                      : 'border-border hover:border-emerald-400'
                  )}
                >
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleSpecialtyToggle(specialty.value)}
                      className="h-4 w-4 rounded border-input text-emerald-700 focus:ring-emerald-600"
                    />
                    <span className="ml-3 text-sm font-medium text-foreground">{specialty.label}</span>
                  </div>
                  {isCustom && (
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                      Custom
                    </span>
                  )}
                </label>
              );
            })}
          </div>

          {errors.subcategories && (
            <p className="text-sm text-destructive" role="alert">
              {errors.subcategories.message}
            </p>
          )}
        </div>
      )}

      <div className="flex gap-4">
        {step > 1 && (
          <Button type="button" variant="outline" onClick={prevStep} className="flex-1">
            <ChevronLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            Previous
          </Button>
        )}

        {step < 5 ? (
          <Button type="button" onClick={nextStep} className="flex-1">
            Next
            <ChevronRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 bg-emerald-700 text-white hover:bg-emerald-800"
          >
            {isSubmitting ? 'Registering...' : 'Complete Registration'}
          </Button>
        )}
      </div>
    </form>
  );
};
