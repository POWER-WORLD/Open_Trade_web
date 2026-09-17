'use client';

import React, { useMemo, useState } from 'react';
const { useForm } = require('react-hook-form');
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
// require UI primitives as `any` to avoid typing mismatches during migration
// @ts-ignore
const FormInput: any = require('@/components/ui/form-input').FormInput || require('@/components/ui/form-input').default;
import { useToast } from '@/components/ui/use-toast';
import { spaceOptions, categoriesOptions, subcategoriesOptions } from '@/pages/sellerloginragistration/Sellertypes';
import { User, Mail, Phone, Lock, Store, Package, Briefcase, ChevronRight, ChevronLeft } from 'lucide-react';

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
    ? err.payload.errors
      .map((item) => item?.message)
      .filter(Boolean)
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
  'hushmail.com'
]);

const registrationSchema = z.object({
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
        message: 'Only famous email providers (e.g. Gmail, Yahoo, Outlook) are allowed. Temporary domains are not permitted.'
      }
    ),
  seller_phone_number: z
    .string()
    .trim()
    .refine((value) => value === '' || value.length >= 10, 'Invalid phone number')
    .optional(),
  seller_password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain uppercase letter')
    .regex(/[a-z]/, 'Password must contain lowercase letter')
    .regex(/[0-9]/, 'Password must contain number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain special character'),
  confirmPassword: z.string(),
  shop_name: z.string().min(2, 'Shop name is required'),
  shop_type: z.enum(['goods', 'services', 'hybrid_seller'], { required_error: 'Please select space type' }),
  categories: z.array(z.string()).min(1, 'Please select at least one category'),
  subcategories: z.array(z.string()).min(1, 'Please select at least one specialty')
}).refine((data) => data.seller_password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword']
});

export const SellerRegistrationForm: React.FC = () => {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);

  const navigate = useNavigate();
  // cast auth context to any to avoid typing issues during incremental migration
  const { register: registerSeller } = useAuth() as any;
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    trigger,
    setValue
    } = useForm({
    resolver: zodResolver(registrationSchema),
    mode: 'onChange',
    defaultValues: {
      categories: [],
      subcategories: []
    }
  });

  React.useEffect(() => {
    register('categories');
    register('subcategories');
  }, [register]);

  const password = watch('seller_password', '');
  const spaceType = watch('shop_type') as 'goods' | 'services' | 'hybrid_seller' | undefined;

  const passwordStrength = useMemo((): PasswordStrength => {
    if (!password) return { strength: 0, label: '', color: '' };

    let strength = 0;
    if (password.length >= 8) strength += 1;
    if (/[A-Z]/.test(password)) strength += 1;
    if (/[a-z]/.test(password)) strength += 1;
    if (/[0-9]/.test(password)) strength += 1;
    if (/[^A-Za-z0-9]/.test(password)) strength += 1;

    if (strength <= 2) return { strength, label: 'Weak', color: 'bg-red-500' };
    if (strength <= 4) return { strength, label: 'Medium', color: 'bg-yellow-500' };
    return { strength, label: 'Strong', color: 'bg-green-500' };
  }, [password]);

  const availableCategories = spaceType ? (categoriesOptions[spaceType] ?? []) : [];

  const availableSpecialties: CategoryOption[] = useMemo(() => {
    if (selectedCategories.length === 0) return [];

    const merged = selectedCategories.reduce((acc: CategoryOption[], categoryValue: string) => {
      const list = subcategoriesOptions[categoryValue as keyof typeof subcategoriesOptions] ?? [];
      return [...acc, ...list];
    }, []);

    return Array.from(new Map(merged.map((item) => [item.value, item])).values());
  }, [selectedCategories]);

  const handleCategoryToggle = (categoryValue: string) => {
    const isSelected = selectedCategories.includes(categoryValue);

    const updated = isSelected
      ? selectedCategories.filter((category) => category !== categoryValue)
      : [...selectedCategories, categoryValue];

    setSelectedCategories(updated);
    setValue('categories', updated, { shouldValidate: true });

    setSelectedSpecialties([]);
    setValue('subcategories', [], { shouldValidate: true });
  };

  const handleSpecialtyToggle = (specialtyValue: string) => {
    const updated = selectedSpecialties.includes(specialtyValue)
      ? selectedSpecialties.filter((specialty) => specialty !== specialtyValue)
      : [...selectedSpecialties, specialtyValue];

    setSelectedSpecialties(updated);
    setValue('subcategories', updated, { shouldValidate: true });
  };

  const nextStep = async () => {
    let fieldsToValidate: (keyof RegistrationFormData)[] = [];

    if (step === 1) {
      fieldsToValidate = ['seller_full_name', 'seller_email', 'seller_phone_number', 'seller_password', 'confirmPassword'];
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
          variant: 'destructive'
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
        variant: 'destructive'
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
        subcategories: selectedSpecialties
      });

      toast({
        title: 'Registration Successful!',
        description: response?.message || 'Please check your email/phone for verification code.'
      });

      navigate('/seller/verify', {
        state: {
          email: data.seller_email,
          phone: data.seller_phone_number
        }
      });
    } catch (error) {
      toast({
        title: 'Registration Failed',
        description: getBackendMessage(error),
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, (err) => console.log('Registration Validation Errors:', err))} className="space-y-6">

      <div className="flex items-center justify-between mb-8">
        {[1, 2, 3, 4, 5].map((s) => (
          <div key={s} className="flex items-center">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                s <= step ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}
            >
              {s}
            </div>
            {s < 5 && (
              <div className={`w-12 h-1 mx-2 ${s < step ? 'bg-blue-600' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Basic Information</h2>

          <FormInput
            label="Full Name"
            icon={User}
            {...register('seller_full_name')}
            autoComplete="name"
            error={errors.seller_full_name?.message}
            placeholder="John Doe"
          />

          <FormInput
            label="Email Address"
            type="email"
            icon={Mail}
            {...register('seller_email')}
            autoComplete="email"
            error={errors.seller_email?.message}
            placeholder="john@example.com"
          />

          <FormInput
            label="Phone Number (Optional)"
            type="tel"
            icon={Phone}
            {...register('seller_phone_number')}
            autoComplete="tel"
            error={errors.seller_phone_number?.message}
            placeholder="+1234567890"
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
                <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${passwordStrength.color}`}
                    style={{ width: `${(passwordStrength.strength / 5) * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-gray-700">{passwordStrength.label}</span>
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
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Business Information</h2>

          <FormInput
            label="Space Name"
            icon={Store}
            {...register('shop_name')}
            error={errors.shop_name?.message}
            placeholder="My Business Name"
          />

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-gray-600">
              Your space name is the brand identity for your business on our marketplace.
            </p>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Business Type</h2>

          <div className="space-y-3">
            {spaceOptions.map((option) => (
              <label key={option.value} className="flex items-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-400 transition-colors">
                <input
                  type="radio"
                  {...register('shop_type')}
                  value={option.value}
                  className="w-4 h-4 text-blue-600"
                />
                <div className="ml-3 flex-1">
                  <p className="font-medium text-gray-900">{option.label}</p>
                  {(option as any).description && (
                    <p className="text-sm text-gray-500">{(option as any).description}</p>
                  )}
                </div>
              </label>
            ))}
          </div>

          {errors.shop_type && (
            <p className="text-sm text-red-600">{errors.shop_type.message}</p>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Select Categories</h2>

          <div className="space-y-3">
            {availableCategories.map((category) => (
              <label key={category.value} className="flex items-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-400 transition-colors">
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(category.value)}
                  onChange={() => handleCategoryToggle(category.value)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="ml-3 font-medium text-gray-900">{category.label}</span>
              </label>
            ))}
          </div>

          {errors.categories && (
            <p className="text-sm text-red-600">{errors.categories.message}</p>
          )}
        </div>
      )}

      {step === 5 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Select Specialties</h2>

          <div className="space-y-3">
            {availableSpecialties.map((specialty) => (
              <label key={specialty.value} className="flex items-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-400 transition-colors">
                <input
                  type="checkbox"
                  checked={selectedSpecialties.includes(specialty.value)}
                  onChange={() => handleSpecialtyToggle(specialty.value)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="ml-3 font-medium text-gray-900">{specialty.label}</span>
              </label>
            ))}
          </div>

          {errors.subcategories && (
            <p className="text-sm text-red-600">{errors.subcategories.message}</p>
          )}
        </div>
      )}

      <div className="flex gap-4">
        {step > 1 && (
          <button type="button" onClick={prevStep} className="flex-1 border rounded px-4 py-2 flex items-center justify-center">
            <ChevronLeft className="w-4 h-4 mr-2" />
            Previous
          </button>
        )}

        {step < 5 ? (
          <button type="button" onClick={nextStep} className="flex-1 bg-blue-600 text-white rounded px-4 py-2 flex items-center justify-center">
            Next
            <ChevronRight className="w-4 h-4 ml-2" />
          </button>
        ) : (
          <button type="submit" disabled={isSubmitting} className="flex-1 bg-green-600 text-white rounded px-4 py-2 flex items-center justify-center disabled:opacity-50">
            {isSubmitting ? 'Registering...' : 'Complete Registration'}
          </button>
        )}
      </div>
    </form>
  );
};
