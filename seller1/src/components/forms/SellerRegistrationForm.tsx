'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import {
  NAV_STATE_KEYS,
  setNavigationState,
  type VerifyEmailNavigationState,
} from '@/lib/navigation-state';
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

interface CategoriesOption {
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
    categories: z.array(z.string()).min(1, 'Please select at least one entry in categories'),
    subcategories: z.array(z.string()).min(1, 'Please select at least one entry in subcategories'),
  })
  .refine((data) => data.seller_password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

const STEP_LABELS = ['Account', 'Space & Type', 'Categories', 'Subcategories'] as const;
const TOTAL_STEPS = STEP_LABELS.length;

interface SelectedTaxonomySummaryProps {
  title: string;
  emptyText: string;
  availableOptions: CategoriesOption[];
  selectedValues: string[];
  customOptions: CategoriesOption[];
  standardTone: 'amber' | 'emerald';
  onDeselectStandard: (value: string) => void;
  onRemoveCustom: (value: string) => void;
}

const STANDARD_TONE_STYLES: Record<
  SelectedTaxonomySummaryProps['standardTone'],
  {
    dot: string;
    pill: string;
    icon: string;
    removeButton: string;
  }
> = {
  amber: {
    dot: 'bg-amber-500',
    pill: 'border-amber-300 bg-amber-50 text-amber-950',
    icon: 'text-amber-600',
    removeButton: 'text-amber-700 hover:bg-amber-200/70 hover:text-amber-950',
  },
  emerald: {
    dot: 'bg-emerald-500',
    pill: 'border-emerald-300 bg-emerald-50 text-emerald-950',
    icon: 'text-emerald-600',
    removeButton: 'text-emerald-700 hover:bg-emerald-200/70 hover:text-emerald-950',
  },
};

const SelectedTaxonomySummary: React.FC<SelectedTaxonomySummaryProps> = ({
  title,
  emptyText,
  availableOptions,
  selectedValues,
  customOptions,
  standardTone,
  onDeselectStandard,
  onRemoveCustom,
}) => {
  const toneStyle = STANDARD_TONE_STYLES[standardTone];
  const customSlugSet = new Set(customOptions.map((item) => item.value));
  const optionLabelMap = new Map(availableOptions.map((item) => [item.value, item.label]));

  const unifiedItems = [
    ...selectedValues.map((value) => ({
      value,
      label: optionLabelMap.get(value) || value,
      isCustom: customSlugSet.has(value),
      isSelected: true,
    })),
    ...customOptions
      .filter((item) => !selectedValues.includes(item.value))
      .map((item) => ({
        value: item.value,
        label: item.label,
        isCustom: true,
        isSelected: false,
      })),
  ];

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
          {title} ({unifiedItems.length})
        </span>
        <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className={cn('h-2 w-2 rounded-full', toneStyle.dot)} aria-hidden="true" />
            Standard
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-violet-500" aria-hidden="true" />
            Custom
          </span>
        </div>
      </div>

      {unifiedItems.length === 0 ? (
        <p className="text-xs text-slate-500">{emptyText}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {unifiedItems.map((item) =>
            item.isCustom ? (
              <span
                key={`custom-${item.value}`}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border border-violet-300 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-950 shadow-sm',
                  !item.isSelected && 'border-dashed opacity-70'
                )}
              >
                <Sparkles className="h-3 w-3 shrink-0 text-violet-600" aria-hidden="true" />
                <span>{item.label}</span>
                <button
                  type="button"
                  onClick={() => onRemoveCustom(item.value)}
                  aria-label={`Remove custom ${item.label}`}
                  className="ml-0.5 rounded-full p-0.5 text-violet-700 transition-colors hover:bg-violet-200/80 hover:text-violet-950"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            ) : (
              <span
                key={`standard-${item.value}`}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold shadow-sm',
                  toneStyle.pill
                )}
              >
                <Tag className={cn('h-3 w-3 shrink-0', toneStyle.icon)} aria-hidden="true" />
                <span>{item.label}</span>
                <button
                  type="button"
                  onClick={() => onDeselectStandard(item.value)}
                  aria-label={`Deselect ${item.label}`}
                  className={cn('ml-0.5 rounded-full p-0.5 transition-colors', toneStyle.removeButton)}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            )
          )}
        </div>
      )}
    </div>
  );
};

export const SellerRegistrationForm: React.FC = () => {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSubcategories, setSelectedSubcategories] = useState<string[]>([]);
  const [customCategories, setCustomCategories] = useState<CategoriesOption[]>([]);
  const [customSubcategories, setCustomSubcategories] = useState<CategoriesOption[]>([]);
  const [newCategoriesInput, setNewCategoriesInput] = useState('');
  const [newSubcategoriesInput, setNewSubcategoriesInput] = useState('');

  const router = useRouter();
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
  const previousSpaceTypeRef = useRef<RegistrationFormData['shop_type'] | undefined>(undefined);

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

  const baseCategories: CategoriesOption[] = spaceType
    ? categoriesOptions[spaceType] ?? []
    : [];

  const availableCategories: CategoriesOption[] = useMemo(() => {
    const map = new Map<string, CategoriesOption>();
    baseCategories.forEach((item) => map.set(item.value, item));
    customCategories.forEach((item) => map.set(item.value, item));
    return Array.from(map.values());
  }, [baseCategories, customCategories]);

  const availableSubcategories: CategoriesOption[] = useMemo(() => {
    if (selectedCategories.length === 0) return customSubcategories;

    const merged = selectedCategories.reduce((acc: CategoriesOption[], categoriesValue: string) => {
      const list =
        subcategoriesOptions[categoriesValue as keyof typeof subcategoriesOptions] ?? [];
      return [...acc, ...list];
    }, []);

    const combined = [...merged, ...customSubcategories];
    return Array.from(new Map(combined.map((item) => [item.value, item])).values());
  }, [selectedCategories, customSubcategories]);

  const pruneSubcategoriesForCategories = (nextCategories: string[]) => {
    const customSlugs = new Set(customSubcategories.map((s) => s.value));
    const validRemainingSubcategories = selectedSubcategories.filter((subValue) => {
      if (customSlugs.has(subValue)) return true;
      return nextCategories.some((cat) => {
        const subList = subcategoriesOptions[cat as keyof typeof subcategoriesOptions] ?? [];
        return subList.some((sub) => sub.value === subValue);
      });
    });

    setSelectedSubcategories(validRemainingSubcategories);
    setValue('subcategories', validRemainingSubcategories, { shouldValidate: true });
  };

  const handleCategoriesToggle = (categoriesValue: string) => {
    const isSelected = selectedCategories.includes(categoriesValue);
    const updated = isSelected
      ? selectedCategories.filter((item) => item !== categoriesValue)
      : [...selectedCategories, categoriesValue];

    setSelectedCategories(updated);
    setValue('categories', updated, { shouldValidate: true });
    pruneSubcategoriesForCategories(updated);
  };

  const handleSubcategoriesToggle = (subcategoriesValue: string) => {
    const updated = selectedSubcategories.includes(subcategoriesValue)
      ? selectedSubcategories.filter((item) => item !== subcategoriesValue)
      : [...selectedSubcategories, subcategoriesValue];

    setSelectedSubcategories(updated);
    setValue('subcategories', updated, { shouldValidate: true });
  };

  const toSlug = (text: string): string =>
    text
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

  const handleAddCustomCategories = () => {
    const trimmed = newCategoriesInput.trim();
    if (!trimmed) return;
    if (trimmed.length < 2) {
      toast({
        title: 'Invalid Categories Name',
        description: 'Name must be at least 2 characters long.',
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
        title: 'Already Exists',
        description: 'This option already exists in the list.',
        variant: 'destructive',
      });
      return;
    }

    const newOption: CategoriesOption = { value: slug, label: trimmed };
    setCustomCategories((prev) => [...prev, newOption]);
    const updated = [...selectedCategories, slug];
    setSelectedCategories(updated);
    setValue('categories', updated, { shouldValidate: true });
    setNewCategoriesInput('');
    toast({
      title: 'Custom Categories Added',
      description: `"${trimmed}" was added and selected.`,
    });
  };

  const handleRemoveCustomCategories = (slug: string) => {
    setCustomCategories((prev) => prev.filter((c) => c.value !== slug));
    const updated = selectedCategories.filter((c) => c !== slug);
    setSelectedCategories(updated);
    setValue('categories', updated, { shouldValidate: true });
    pruneSubcategoriesForCategories(updated);
  };

  const handleAddCustomSubcategories = () => {
    const trimmed = newSubcategoriesInput.trim();
    if (!trimmed) return;
    if (trimmed.length < 2) {
      toast({
        title: 'Invalid Subcategories Name',
        description: 'Subcategories name must be at least 2 characters long.',
        variant: 'destructive',
      });
      return;
    }

    const slug = toSlug(trimmed);
    if (!slug) return;

    if (
      availableSubcategories.some(
        (s) => s.value === slug || s.label.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      toast({
        title: 'Subcategories Entry Already Exists',
        description: 'This entry already exists in the list.',
        variant: 'destructive',
      });
      return;
    }

    const newOption: CategoriesOption = { value: slug, label: trimmed };
    setCustomSubcategories((prev) => [...prev, newOption]);
    const updated = [...selectedSubcategories, slug];
    setSelectedSubcategories(updated);
    setValue('subcategories', updated, { shouldValidate: true });
    setNewSubcategoriesInput('');
    toast({
      title: 'Custom Subcategories Added',
      description: `"${trimmed}" was added and selected.`,
    });
  };

  const handleRemoveCustomSubcategories = (slug: string) => {
    setCustomSubcategories((prev) => prev.filter((s) => s.value !== slug));
    const updated = selectedSubcategories.filter((s) => s !== slug);
    setSelectedSubcategories(updated);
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
      fieldsToValidate = ['shop_name', 'shop_type'];
    } else if (step === 3) {
      fieldsToValidate = ['categories'];
      if (selectedCategories.length === 0) {
        toast({
          title: 'Selection Required',
          description: 'Please select at least one entry in categories',
          variant: 'destructive',
        });
        return;
      }
    }

    const isValid = await trigger(fieldsToValidate);
    if (!isValid) return;

    if (step === 2 && previousSpaceTypeRef.current !== spaceType) {
      previousSpaceTypeRef.current = spaceType;
      setSelectedCategories([]);
      setSelectedSubcategories([]);
      setValue('categories', []);
      setValue('subcategories', []);
    }

    setStep((prev) => Math.min(prev + 1, TOTAL_STEPS));
  };

  const prevStep = () => {
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const onSubmit = async (data: RegistrationFormData) => {
    if (selectedSubcategories.length === 0) {
      toast({
        title: 'Selection Required',
        description: 'Please select at least one entry in subcategories',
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
        subcategories: selectedSubcategories,
      });

      const pendingToken =
        typeof response?.pendingToken === 'string' ? response.pendingToken : undefined;
      const resolvedEmail =
        typeof response?.email === 'string' ? response.email : data.seller_email;

      toast({
        title: 'Verification Code Sent!',
        description:
          typeof response?.message === 'string'
            ? response.message
            : 'Please check your email for the verification code.',
      });

      setNavigationState<VerifyEmailNavigationState>(NAV_STATE_KEYS.VERIFY_EMAIL, {
        email: resolvedEmail,
        ...(pendingToken ? { pendingToken } : {}),
      });
      const verifyUrl = resolvedEmail
        ? `/seller/verify?email=${encodeURIComponent(resolvedEmail)}`
        : '/seller/verify';
      router.push(verifyUrl);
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
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Space &amp; Business Type</h2>
            <p className="mt-1 text-sm text-slate-600">
              Name your storefront and choose whether you sell goods, services, or both.
            </p>
          </div>

          <FormInput
            label="Space Name"
            icon={Store}
            {...register('shop_name')}
            error={errors.shop_name?.message}
            placeholder="My Business Name"
          />

          <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5">
            <p className="text-xs font-medium text-amber-900 sm:text-sm">
              Your space name is the brand identity for your business on OpenedTrade.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-semibold text-slate-800">Business Type</p>
            <div className="space-y-3" role="radiogroup" aria-label="Business Type">
              {spaceOptions.map((option) => {
                const isSelected = spaceType === option.value;
                return (
                  <label
                    key={option.value}
                    className={cn(
                      'flex cursor-pointer items-center rounded-xl border-2 p-4 transition-colors',
                      isSelected
                        ? 'border-amber-500 bg-amber-50/60 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-amber-300'
                    )}
                  >
                    <input
                      type="radio"
                      {...register('shop_type')}
                      value={option.value}
                      className="h-4 w-4 text-amber-600 focus:ring-amber-500"
                    />
                    <div className="ml-3 flex-1">
                      <p className="font-semibold text-slate-900">{option.label}</p>
                      {'description' in option && option.description && (
                        <p className="text-sm text-slate-600">{String(option.description)}</p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            {errors.shop_type && (
              <p className="text-sm text-destructive" role="alert">
                {errors.shop_type.message}
              </p>
            )}
          </div>
        </div>
      )}

      {step === 3 && (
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
              htmlFor="custom-categories-input"
              className="flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Can&apos;t find your categories? Add a custom one:</span>
            </label>
            <div className="flex gap-2">
              <input
                id="custom-categories-input"
                type="text"
                value={newCategoriesInput}
                onChange={(e) => setNewCategoriesInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomCategories();
                  }
                }}
                placeholder="Enter custom categories (e.g. Handmade Woodcraft, Organic Spices)"
                className="flex-1 rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button type="button" onClick={handleAddCustomCategories} size="sm">
                <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Add
              </Button>
            </div>
          </div>

          <SelectedTaxonomySummary
            title="Selected & Custom Categories"
            emptyText="No categories selected yet. Choose from the list below or add a custom category above."
            availableOptions={availableCategories}
            selectedValues={selectedCategories}
            customOptions={customCategories}
            standardTone="amber"
            onDeselectStandard={handleCategoriesToggle}
            onRemoveCustom={handleRemoveCustomCategories}
          />

          <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
            {availableCategories.map((catItem) => {
              const isChecked = selectedCategories.includes(catItem.value);
              const isCustom = customCategories.some((c) => c.value === catItem.value);
              return (
                <label
                  key={catItem.value}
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
                      onChange={() => handleCategoriesToggle(catItem.value)}
                      className="h-4 w-4 rounded border-input text-primary focus:ring-ring"
                    />
                    <span className="ml-3 text-sm font-medium text-foreground">{catItem.label}</span>
                  </div>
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

      {step === 4 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">
                Select Subcategories
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Refine your store offering with specific subcategories or add custom ones.
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              {selectedSubcategories.length} selected
            </span>
          </div>

          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <label
              htmlFor="custom-subcategories-input"
              className="flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <Sparkles className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>Add custom subcategories:</span>
            </label>
            <div className="flex gap-2">
              <input
                id="custom-subcategories-input"
                type="text"
                value={newSubcategoriesInput}
                onChange={(e) => setNewSubcategoriesInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomSubcategories();
                  }
                }}
                placeholder="Enter custom subcategories (e.g. Bespoke Tailoring, Emergency Plumbing)"
                className="flex-1 rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <Button
                type="button"
                onClick={handleAddCustomSubcategories}
                size="sm"
                className="bg-emerald-700 text-white hover:bg-emerald-800"
              >
                <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Add
              </Button>
            </div>
          </div>

          <SelectedTaxonomySummary
            title="Selected & Custom Subcategories"
            emptyText="No subcategories selected yet. Choose from the list below or add a custom subcategory above."
            availableOptions={availableSubcategories}
            selectedValues={selectedSubcategories}
            customOptions={customSubcategories}
            standardTone="emerald"
            onDeselectStandard={handleSubcategoriesToggle}
            onRemoveCustom={handleRemoveCustomSubcategories}
          />

          <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
            {availableSubcategories.map((subItem) => {
              const isChecked = selectedSubcategories.includes(subItem.value);
              const isCustom = customSubcategories.some((s) => s.value === subItem.value);
              return (
                <label
                  key={subItem.value}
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
                      onChange={() => handleSubcategoriesToggle(subItem.value)}
                      className="h-4 w-4 rounded border-input text-emerald-700 focus:ring-emerald-600"
                    />
                    <span className="ml-3 text-sm font-medium text-foreground">{subItem.label}</span>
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

        {step < TOTAL_STEPS ? (
          <Button
            type="button"
            onClick={nextStep}
            className="flex-1 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950 shadow-sm hover:brightness-105"
          >
            Next
            <ChevronRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950 shadow-sm hover:brightness-105"
          >
            {isSubmitting ? 'Registering...' : 'Complete Registration'}
          </Button>
        )}
      </div>
    </form>
  );
};
