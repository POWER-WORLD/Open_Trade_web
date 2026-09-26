'use client';

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { OTPInput } from '@/components/ui/otp-input';
import { useToast } from '@/components/ui/use-toast';
import { Mail, CheckCircle2, ArrowRight, RefreshCw, LogIn, Edit2 } from 'lucide-react';
import { apiRequest } from '@/services/apiClient';

interface LocationState {
  email?: string;
}

export const OTPVerification: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyOTP, currentUser } = useAuth();
  const { toast } = useToast();

  const state = location.state as LocationState | null;
  const initialEmail = (state?.email || currentUser?.email || currentUser?.seller_email || '').trim();

  const [email, setEmail] = useState<string>(initialEmail);
  const [isEditingEmail, setIsEditingEmail] = useState<boolean>(!initialEmail);
  const [otp, setOtp] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(60);
  const [canResend, setCanResend] = useState<boolean>(false);

  // If seller is already logged in and verified, redirect directly to dashboard
  useEffect(() => {
    if (currentUser?.email_verified || currentUser?.emailVerified || currentUser?.seller_verification_status === 'verified') {
      navigate('/seller/dashboard', { replace: true });
    }
  }, [currentUser, navigate]);

  // Resend countdown timer
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [countdown]);

  const handleVerify = async () => {
    const cleanEmail = email.trim();
    const cleanOtp = otp.trim();

    if (!cleanEmail) {
      toast({
        title: 'Email Required',
        description: 'Please provide a registered email address to verify.',
        variant: 'destructive'
      });
      setIsEditingEmail(true);
      return;
    }

    if (cleanOtp.length !== 6) {
      toast({
        title: 'Invalid OTP Code',
        description: 'Please enter the complete 6-digit verification code.',
        variant: 'destructive'
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await verifyOTP({
        email: cleanEmail,
        otp: cleanOtp
      });

      toast({
        title: 'Email Verified Successfully!',
        description: 'Your seller account has been verified. Welcome to Open Trade!'
      });

      navigate('/seller/dashboard', { replace: true });
    } catch (error) {
      toast({
        title: 'Verification Failed',
        description: error instanceof Error ? error.message : 'Invalid or expired OTP code. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      toast({
        title: 'Email Required',
        description: 'Please enter your email address to receive a verification code.',
        variant: 'destructive'
      });
      setIsEditingEmail(true);
      return;
    }

    if (!canResend || isResending) return;

    setIsResending(true);
    try {
      const response = await apiRequest('/api/auth/resend-otp', {
        method: 'POST',
        body: {
          email: cleanEmail,
          purpose: 'registration_email'
        }
      }) as { message?: string; dev_otp?: { email?: string } };

      toast({
        title: 'Verification Code Resent',
        description: response?.message || `A new 6-digit code has been sent to ${cleanEmail}.`
      });

      setOtp('');
      setCountdown(60);
      setCanResend(false);
    } catch (error) {
      toast({
        title: 'Resend Failed',
        description: error instanceof Error ? error.message : 'Could not resend OTP. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="text-center space-y-2">
        <div className="mx-auto w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-2 shadow-inner">
          <Mail className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Email Verification</h2>
        <p className="text-sm text-gray-600 max-w-sm mx-auto">
          Please enter the 6-digit verification code sent to your email to verify your seller account.
        </p>

        {/* Target Email Display / Edit Field */}
        <div className="pt-2">
          {isEditingEmail ? (
            <div className="flex items-center gap-2 max-w-xs mx-auto">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => setIsEditingEmail(false)}
                className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition"
              >
                Set
              </button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded-full text-xs font-medium">
              <Mail size={13} className="text-blue-600" />
              <span>{email || 'No email provided'}</span>
              <button
                type="button"
                onClick={() => setIsEditingEmail(true)}
                className="text-blue-500 hover:text-blue-800 transition ml-1"
                title="Change Email"
              >
                <Edit2 size={12} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* OTP Input Container */}
      <div className="py-2">
        <div className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
          6-Digit Verification Code
        </div>
        <OTPInput length={6} value={otp} onChange={setOtp} />
      </div>

      {/* Action Buttons */}
      <div className="space-y-3">
        <button
          onClick={handleVerify}
          disabled={isSubmitting || otp.trim().length !== 6}
          className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-medium rounded-xl py-3 px-4 shadow-sm hover:shadow transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Verifying Email...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Verify & Continue</span>
            </>
          )}
        </button>

        <div className="flex items-center justify-between text-xs pt-1 px-1">
          <button
            type="button"
            onClick={handleResend}
            disabled={!canResend || isResending}
            className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 disabled:text-gray-400 font-medium transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
            <span>{canResend ? 'Resend Code' : `Resend code in ${countdown}s`}</span>
          </button>

          <Link
            to="/seller/login"
            className="inline-flex items-center gap-1 text-gray-500 hover:text-gray-800 font-medium transition"
          >
            <LogIn size={13} />
            <span>Back to Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
