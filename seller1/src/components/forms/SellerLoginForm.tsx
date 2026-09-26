'use client';

import React, { useState } from 'react';
const { useForm } = require('react-hook-form');
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
// require UI primitives as `any` to avoid typing mismatches during migration
// @ts-ignore
const FormInput: any = require('@/components/ui/form-input').FormInput || require('@/components/ui/form-input').default;
// Button was replaced with native buttons to avoid typing issues
// @ts-ignore
const OTPInput: any = require('@/components/ui/otp-input').OTPInput || require('@/components/ui/otp-input').default;
import { useToast } from '@/components/ui/use-toast';
import { apiRequest } from '@/services/apiClient';
import { Mail, Lock } from 'lucide-react';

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
    ? err.payload.errors
      .map((item) => item?.message)
      .filter(Boolean)
    : [];

  if (validationMessages.length > 0) {
    return validationMessages.join('\n');
  }

  return err?.message || 'Login failed';
};

const loginSchema = z.object({
  emailOrPhone: z.string().min(1, 'Email or phone is required'),
  password: z.string().min(1, 'Password is required')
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
    confirmPassword: ''
  });
  const navigate = useNavigate();
  const { login } = useAuth();
  const { toast } = useToast();

    const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema)
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsSubmitting(true);
    try {
          const response = await (login as any)({
        emailOrPhone: data.emailOrPhone,
        password: data.password
      });

      toast({
        title: "Login Successful!",
        description: response?.message || "Welcome back to your dashboard.",
      });

      navigate('/seller/dashboard');
    } catch (error) {
      const backendMessage = getBackendMessage(error);

      if (backendMessage.toLowerCase().includes('not verified') || backendMessage.toLowerCase().includes('verify your')) {
        toast({
          title: "Account Verification Required",
          description: backendMessage,
          variant: "destructive"
        });
        const isEmail = data.emailOrPhone.includes('@');
        const resolvedEmail = isEmail
          ? data.emailOrPhone
          : ((error as any)?.payload?.email || (error as any)?.email || undefined);
        navigate('/seller/verify', {
          state: {
            email: resolvedEmail
          }
        });
        return;
      }

      toast({
        title: "Login Failed",
        description: backendMessage,
        variant: "destructive"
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

  const setForgotField = (field: keyof ForgotForm) => (event: React.ChangeEvent<HTMLInputElement>) => {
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

  React.useEffect(() => {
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
        variant: 'destructive'
      });
      return;
    }

    try {
      setForgotSubmitting(true);
      await apiRequest('/api/auth/forgot-password/request-otp', {
        method: 'POST',
        body: {
          email: forgotForm.email.trim()
        }
      });

      setForgotOtpRequested(true);
      setForgotCountdown(60);
      setForgotCanResend(false);
      toast({
        title: 'OTP sent',
        description: 'A password reset OTP has been sent to your email.'
      });
    } catch (error) {
      toast({
        title: 'OTP request failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive'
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
        variant: 'destructive'
      });
      return;
    }

    if (!forgotForm.newPassword || !forgotForm.confirmPassword) {
      toast({
        title: 'Missing password',
        description: 'Please enter new and confirm password.',
        variant: 'destructive'
      });
      return;
    }

    if (forgotForm.newPassword !== forgotForm.confirmPassword) {
      toast({
        title: 'Password mismatch',
        description: 'New password and confirm password must match.',
        variant: 'destructive'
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
          confirmPassword: forgotForm.confirmPassword
        }
      });

      toast({
        title: 'Password reset successful',
        description: 'You can now login with your new password.'
      });
      closeForgotModal();
    } catch (error) {
      toast({
        title: 'Password reset failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive'
      });
    } finally {
      setForgotSubmitting(false);
    }
  };

  return (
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
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            autoComplete="off"
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700">Remember me</span>
        </label>

        <button
          type="button"
          onClick={handleForgotPassword}
          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
        >
          Forgot password?
        </button>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg disabled:opacity-50"
      >
        {isSubmitting ? 'Signing in...' : 'Sign In'}
      </button>

      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Forgot Password</h3>

            <FormInput
              label="Registered Email"
              type="email"
              value={forgotForm.email}
              onChange={setForgotField('email')}
              disabled={forgotSubmitting || forgotOtpRequested}
              placeholder="you@example.com"
            />

            {!forgotOtpRequested ? (
              <button type="button" onClick={requestForgotOtp} disabled={forgotSubmitting} className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg disabled:opacity-50">
                {forgotSubmitting ? 'Sending OTP...' : 'Send OTP'}
              </button>
            ) : (
              <>
                <div>
                  <p className="text-sm text-gray-600 text-center mb-2">Enter OTP</p>
                  <OTPInput length={6} value={forgotForm.otp} onChange={(value: string) => setForgotForm((prev) => ({ ...prev, otp: value }))} />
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

                <div className="flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={resendForgotOtp}
                    disabled={!forgotCanResend || forgotSubmitting}
                    className="text-blue-600 disabled:text-gray-400"
                  >
                    {forgotCanResend ? 'Resend OTP' : `Resend in ${forgotCountdown}s`}
                  </button>

                  <button type="button" onClick={resetForgotPassword} disabled={forgotSubmitting || forgotForm.otp.length !== 6} className="bg-blue-600 text-white px-3 py-1 rounded disabled:opacity-50">
                    {forgotSubmitting ? 'Resetting...' : 'Reset Password'}
                  </button>
                </div>
              </>
            )}

            <div className="flex justify-end">
              <button type="button" onClick={closeForgotModal} disabled={forgotSubmitting} className="border px-3 py-1 rounded disabled:opacity-50">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
