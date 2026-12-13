'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  clearPendingRegistration,
  readPendingRegistration,
  useAuth,
  writePendingRegistration,
} from '@/contexts/AuthContext';
import {
  clearNavigationState,
  getNavigationState,
  NAV_STATE_KEYS,
  type VerifyEmailNavigationState,
} from '@/lib/navigation-state';
import { Button } from '@/components/ui/button';
import { OTPInput } from '@/components/ui/otp-input';
import { useToast } from '@/components/ui/use-toast';
import { Mail, CheckCircle2, RefreshCw, LogIn, Edit2 } from 'lucide-react';
import { apiRequest } from '@/services/apiClient';

export const OTPVerification: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { verifyOTP, currentUser } = useAuth();
  const { toast } = useToast();

  const queryEmail = (searchParams?.get('email') || '').trim();

  const [email, setEmail] = useState<string>(queryEmail);
  const [registeredEmail, setRegisteredEmail] = useState<string>(queryEmail);
  const [pendingToken, setPendingToken] = useState<string | undefined>(undefined);
  const [isEditingEmail, setIsEditingEmail] = useState<boolean>(!queryEmail);
  const [otp, setOtp] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(60);
  const [canResend, setCanResend] = useState<boolean>(false);

  // Hydrate email and pendingToken safely on client mount from navigation state or session storage
  useEffect(() => {
    const navState = getNavigationState<VerifyEmailNavigationState>(NAV_STATE_KEYS.VERIFY_EMAIL);
    const storedPending = readPendingRegistration();
    const resolvedEmail = String(
      navState?.email ||
        queryEmail ||
        storedPending?.email ||
        currentUser?.seller_email ||
        currentUser?.email ||
        ''
    ).trim();

    const resolvedPendingToken =
      navState?.pendingToken ||
      (storedPending?.pendingToken &&
      storedPending.email &&
      storedPending.email.toLowerCase() === resolvedEmail.toLowerCase()
        ? storedPending.pendingToken
        : undefined);

    if (resolvedEmail) {
      setEmail((prev) => prev || resolvedEmail);
      setRegisteredEmail((prev) => prev || resolvedEmail);
      setIsEditingEmail(false);
    }
    if (resolvedPendingToken) {
      setPendingToken((prev) => prev || resolvedPendingToken);
    }
  }, [currentUser, queryEmail]);

  const getMatchingPendingToken = (targetEmail: string): string | undefined => {
    if (!pendingToken || !registeredEmail) return undefined;
    return targetEmail.toLowerCase() === registeredEmail.toLowerCase() ? pendingToken : undefined;
  };

  // If seller is already logged in and verified, redirect directly to dashboard
  useEffect(() => {
    if (currentUser?.email_verified || currentUser?.seller_verification_status === 'verified') {
      router.replace('/seller/dashboard');
    }
  }, [currentUser, router]);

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

    const activePendingToken = getMatchingPendingToken(cleanEmail);

    setIsSubmitting(true);
    try {
      await verifyOTP({
        email: cleanEmail,
        otp: cleanOtp,
        ...(activePendingToken ? { pendingToken: activePendingToken } : {}),
      });

      clearPendingRegistration();
      clearNavigationState(NAV_STATE_KEYS.VERIFY_EMAIL);

      toast({
        title: 'Email Verified Successfully!',
        description: 'Your seller account has been verified. Welcome to OpenedTrade!'
      });

      router.replace('/seller/dashboard');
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

    const activePendingToken = getMatchingPendingToken(cleanEmail);

    setIsResending(true);
    try {
      const response = await apiRequest('/api/auth/resend-otp', {
        method: 'POST',
        body: {
          email: cleanEmail,
          ...(activePendingToken ? { pendingToken: activePendingToken } : {}),
          purpose: 'registration_email'
        }
      }) as { message?: string; pendingToken?: string; email?: string; dev_otp?: { email?: string } };

      if (typeof response?.pendingToken === 'string' && response.pendingToken) {
        const nextEmail = response.email || cleanEmail;
        setPendingToken(response.pendingToken);
        setRegisteredEmail(nextEmail);
        writePendingRegistration({ email: nextEmail, pendingToken: response.pendingToken });
      }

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
      <div className="space-y-2 text-center">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 shadow-inner">
          <Mail className="h-6 w-6" />
        </div>
        <h3 className="text-xl font-bold tracking-tight text-slate-900">Email Verification</h3>
        <p className="mx-auto max-w-sm text-sm text-slate-600">
          Please enter the 6-digit verification code sent to your email to verify your seller account.
        </p>

        {/* Target Email Display / Edit Field */}
        <div className="pt-2">
          {isEditingEmail ? (
            <div className="mx-auto flex max-w-xs items-center gap-2">
              <input
                type="email"
                aria-label="Verification email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="flex-1 rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button
                type="button"
                size="sm"
                onClick={() => setIsEditingEmail(false)}
              >
                Set
              </Button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              <Mail size={13} className="text-amber-600" aria-hidden="true" />
              <span>{email || 'No email provided'}</span>
              <button
                type="button"
                onClick={() => setIsEditingEmail(true)}
                aria-label="Change verification email"
                className="ml-1 text-amber-700 transition hover:text-amber-900"
                title="Change Email"
              >
                <Edit2 size={12} aria-hidden="true" />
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
        <Button
          type="button"
          onClick={handleVerify}
          disabled={isSubmitting || otp.trim().length !== 6}
          className="w-full rounded-xl py-3"
        >
          {isSubmitting ? (
            <>
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Verifying Email...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />
              <span>Verify &amp; Continue</span>
            </>
          )}
        </Button>

        <div className="flex items-center justify-between px-1 pt-1 text-xs">
          <button
            type="button"
            onClick={handleResend}
            disabled={!canResend || isResending}
            className="inline-flex items-center gap-1.5 font-semibold text-amber-600 transition hover:text-amber-700 disabled:text-slate-400"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isResending ? 'animate-spin' : ''}`} />
            <span>{canResend ? 'Resend Code' : `Resend code in ${countdown}s`}</span>
          </button>

          <Link
            href="/seller/login"
            className="inline-flex items-center gap-1 font-medium text-slate-500 transition hover:text-slate-800"
          >
            <LogIn size={13} />
            <span>Back to Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
