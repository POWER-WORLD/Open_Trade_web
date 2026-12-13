'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import {
  NAV_STATE_KEYS,
  setNavigationState,
  type VerifyEmailNavigationState,
} from '@/lib/navigation-state';
import { KeyRound, Lock, Mail } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';
import { OTPInput } from '@/components/ui/otp-input';
import { useToast } from '@/components/ui/use-toast';
import BaseModal from '@/components/common/BaseModal';
import { apiRequest } from '@/services/apiClient';

interface BackendError {
  payload?: { errors: Array<{ message?: string }> };
  message?: string;
}

interface ForgotForm {
  email: string;
  otp: string;
  newPassword: string;
  confirmPassword: string;
}

const getBackendMessage = (error: BackendError | unknown): string => {
  const err = error as BackendError;
  const validationMessages = Array.isArray(err?.payload?.errors)
    ? err.payload.errors.map((item) => item?.message).filter(Boolean)
    : [];

  if (validationMessages.length > 0) {
    return validationMessages.join('\n');
  }

  return err?.message || 'Login failed';
};

const loginSchema = z.object({
  emailOrPhone: z.string().min(1, 'Email or phone is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export const SellerLoginForm: React.FC = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotSubmitting, setForgotSubmitting] = useState(false);
  const [forgotOtpRequested, setForgotOtpRequested] = useState(false);
  const [forgotCountdown, setForgotCountdown] = useState(60);
  const [forgotCanResend, setForgotCanResend] = useState(false);
  const [forgotForm, setForgotForm] = useState<ForgotForm>({
    email: '',
    otp: '',
    newPassword: '',
    confirmPassword: '',
  });
  const router = useRouter();
  const { login } = useAuth();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsSubmitting(true);
    try {
      const response = await login({
        emailOrPhone: data.emailOrPhone,
        password: data.password,
      });

      toast({
        title: 'Login Successful!',
        description:
          typeof response?.message === 'string'
            ? response.message
            : 'Welcome back to your dashboard.',
      });

      router.push('/seller/dashboard');
    } catch (error) {
      const backendMessage = getBackendMessage(error);

      if (
        backendMessage.toLowerCase().includes('not verified') ||
        backendMessage.toLowerCase().includes('verify your')
      ) {
        toast({
          title: 'Account Verification Required',
          description: backendMessage,
          variant: 'destructive',
        });
        const isEmail = data.emailOrPhone.includes('@');
        const resolvedEmail = isEmail
          ? data.emailOrPhone
          : (error as { payload?: { email?: string }; email?: string })?.payload?.email ||
            (error as { email?: string })?.email ||
            undefined;
        setNavigationState<VerifyEmailNavigationState>(NAV_STATE_KEYS.VERIFY_EMAIL, {
          email: resolvedEmail,
        });
        const verifyUrl = resolvedEmail
          ? `/seller/verify?email=${encodeURIComponent(resolvedEmail)}`
          : '/seller/verify';
        router.push(verifyUrl);
        return;
      }

      toast({
        title: 'Login Failed',
        description: backendMessage,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    setForgotModalOpen(true);
    setForgotForm({ email: '', otp: '', newPassword: '', confirmPassword: '' });
    setForgotOtpRequested(false);
    setForgotCountdown(60);
    setForgotCanResend(false);
  };

  const setForgotField =
    (field: keyof ForgotForm) => (event: React.ChangeEvent<HTMLInputElement>) => {
      setForgotForm((prev) => ({ ...prev, [field]: event.target.value }));
    };

  const closeForgotModal = () => {
    if (forgotSubmitting) return;
    setForgotModalOpen(false);
    setForgotForm({ email: '', otp: '', newPassword: '', confirmPassword: '' });
    setForgotOtpRequested(false);
    setForgotCountdown(60);
    setForgotCanResend(false);
  };

  useEffect(() => {
    if (!forgotModalOpen || !forgotOtpRequested) return;
    if (forgotCountdown <= 0) {
      setForgotCanResend(true);
      return;
    }

    const timer = setTimeout(() => setForgotCountdown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [forgotModalOpen, forgotOtpRequested, forgotCountdown]);

  const requestForgotOtp = async () => {
    if (!forgotForm.email.trim()) {
      toast({
        title: 'Missing email',
        description: 'Please enter your registered email.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setForgotSubmitting(true);
      await apiRequest('/api/auth/forgot-password/request-otp', {
        method: 'POST',
        body: {
          email: forgotForm.email.trim(),
        },
      });

      setForgotOtpRequested(true);
      setForgotCountdown(60);
      setForgotCanResend(false);
      toast({
        title: 'OTP sent',
        description: 'A password reset OTP has been sent to your email.',
      });
    } catch (error) {
      toast({
        title: 'OTP request failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setForgotSubmitting(false);
    }
  };

  const resendForgotOtp = async () => {
    if (!forgotCanResend || forgotSubmitting) return;
    await requestForgotOtp();
  };

  const resetForgotPassword = async () => {
    if (!forgotOtpRequested) return;

    if (forgotForm.otp.length !== 6) {
      toast({
        title: 'Invalid OTP',
        description: 'Please enter a valid 6-digit OTP.',
        variant: 'destructive',
      });
      return;
    }

    if (!forgotForm.newPassword || !forgotForm.confirmPassword) {
      toast({
        title: 'Missing password',
        description: 'Please enter new and confirm password.',
        variant: 'destructive',
      });
      return;
    }

    if (forgotForm.newPassword !== forgotForm.confirmPassword) {
      toast({
        title: 'Password mismatch',
        description: 'New password and confirm password must match.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setForgotSubmitting(true);
      await apiRequest('/api/auth/forgot-password/reset', {
        method: 'POST',
        body: {
          email: forgotForm.email.trim(),
          otp: forgotForm.otp,
          newPassword: forgotForm.newPassword,
          confirmPassword: forgotForm.confirmPassword,
        },
      });

      toast({
        title: 'Password reset successful',
        description: 'You can now login with your new password.',
      });
      closeForgotModal();
    } catch (error) {
      toast({
        title: 'Password reset failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setForgotSubmitting(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <FormInput
          label="Email or Phone"
          icon={Mail}
          {...register('emailOrPhone')}
          autoComplete="username"
          error={errors.emailOrPhone?.message}
          placeholder="Enter your email or phone"
        />

        <FormInput
          label="Password"
          type="password"
          icon={Lock}
          {...register('password')}
          autoComplete="current-password"
          error={errors.password?.message}
          placeholder="Enter your password"
        />

        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              autoComplete="off"
              className="h-4 w-4 rounded border-input text-primary focus:ring-ring"
            />
            <span className="text-sm text-foreground">Remember me</span>
          </label>

          <button
            type="button"
            onClick={handleForgotPassword}
            className="text-sm font-semibold text-amber-600 transition-colors hover:text-amber-700"
          >
            Forgot password?
          </button>
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950 shadow-sm transition-all hover:brightness-105"
        >
          {isSubmitting ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>

      <BaseModal
        isOpen={forgotModalOpen}
        onClose={closeForgotModal}
        title="Forgot Password"
        description="Reset your seller account password with a one-time email verification code."
        icon={KeyRound}
        closeDisabled={forgotSubmitting}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={closeForgotModal}
              disabled={forgotSubmitting}
            >
              Close
            </Button>
            {!forgotOtpRequested ? (
              <Button
                type="button"
                onClick={requestForgotOtp}
                disabled={forgotSubmitting}
              >
                {forgotSubmitting ? 'Sending OTP...' : 'Send OTP'}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={resetForgotPassword}
                disabled={forgotSubmitting || forgotForm.otp.length !== 6}
              >
                {forgotSubmitting ? 'Resetting...' : 'Reset Password'}
              </Button>
            )}
          </>
        }
      >
        <div className="space-y-4">
          <FormInput
            label="Registered Email"
            type="email"
            value={forgotForm.email}
            onChange={setForgotField('email')}
            disabled={forgotSubmitting || forgotOtpRequested}
            placeholder="you@example.com"
          />

          {forgotOtpRequested && (
            <>
              <div>
                <p className="mb-2 text-center text-sm text-muted-foreground">Enter OTP</p>
                <OTPInput
                  length={6}
                  value={forgotForm.otp}
                  onChange={(value: string) => setForgotForm((prev) => ({ ...prev, otp: value }))}
                />
              </div>

              <FormInput
                label="New Password"
                type="password"
                value={forgotForm.newPassword}
                onChange={setForgotField('newPassword')}
                disabled={forgotSubmitting}
              />

              <FormInput
                label="Confirm Password"
                type="password"
                value={forgotForm.confirmPassword}
                onChange={setForgotField('confirmPassword')}
                disabled={forgotSubmitting}
              />

              <div className="flex items-center justify-end text-sm">
                <button
                  type="button"
                  onClick={resendForgotOtp}
                  disabled={!forgotCanResend || forgotSubmitting}
                  className="font-medium text-primary hover:text-primary/80 disabled:text-muted-foreground"
                >
                  {forgotCanResend ? 'Resend OTP' : `Resend in ${forgotCountdown}s`}
                </button>
              </div>
            </>
          )}
        </div>
      </BaseModal>
    </>
  );
};
