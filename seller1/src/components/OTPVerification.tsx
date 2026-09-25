'use client';

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
// require UI primitives as `any` to avoid typing mismatches during migration
// @ts-ignore
const OTPInput: any = require('@/components/ui/otp-input').OTPInput || require('@/components/ui/otp-input').default;
import { useToast } from '@/components/ui/use-toast';
import { Mail, Phone } from 'lucide-react';
import { apiRequest } from '@/services/apiClient';

interface LocationState {
  email?: string;
  phone?: string;
}

interface VerifyOTPData {
  email?: string;
  phone?: string;
  otp?: string;
  emailOtp?: string;
  phoneOtp?: string;
}

export const OTPVerification: React.FC = () => {
  const [otp, setOtp] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  // cast auth context to any to avoid typing issues during incremental migration
  const { verifyOTP, currentUser } = useAuth() as any;
  const { toast } = useToast();

  const state = location.state as LocationState | null;
  const email = state?.email || currentUser?.email;
  const phone = state?.phone || currentUser?.phone;
  const verifyBoth = !!email && !!phone;

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [countdown]);

  const handleVerify = async () => {
    const hasEmailOtp = emailOtp.trim().length === 6;
    const hasPhoneOtp = phoneOtp.trim().length === 6;

    if (verifyBoth) {
      if (!hasEmailOtp && !hasPhoneOtp) {
        toast({
          title: "Verification Required",
          description: "Please enter at least one 6-digit verification code (Email OTP or Phone OTP)",
          variant: "destructive"
        });
        return;
      }
      if (emailOtp.trim().length > 0 && emailOtp.trim().length !== 6) {
        toast({
          title: "Invalid Email OTP",
          description: "Email OTP must be a 6-digit code",
          variant: "destructive"
        });
        return;
      }
      if (phoneOtp.trim().length > 0 && phoneOtp.trim().length !== 6) {
        toast({
          title: "Invalid Phone OTP",
          description: "Phone OTP must be a 6-digit code",
          variant: "destructive"
        });
        return;
      }
    } else {
      if (otp.length !== 6) {
        toast({
          title: "Invalid OTP",
          description: "Please enter a 6-digit code",
          variant: "destructive"
        });
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const verifyData: VerifyOTPData = {
        email,
        phone,
        ...(verifyBoth
          ? {
              ...(hasEmailOtp ? { emailOtp } : {}),
              ...(hasPhoneOtp ? { phoneOtp } : {})
            }
          : { otp })
      };

      await verifyOTP(verifyData);

      toast({
        title: "Verification Successful!",
        description: "Your account has been verified.",
      });

      navigate('/seller/dashboard');
    } catch (error) {
      toast({
        title: "Verification Failed",
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!canResend) return;

    try {
      if (verifyBoth) {
        await Promise.all([
          apiRequest('/api/auth/resend-otp', {
            method: 'POST',
            body: { email }
          }).catch(() => apiRequest('/api/seller/resend-otp', { method: 'POST', body: { email } })),
          apiRequest('/api/auth/resend-otp', {
            method: 'POST',
            body: { phone }
          }).catch(() => apiRequest('/api/seller/resend-otp', { method: 'POST', body: { phone } }))
        ]);
      } else {
        const resendPayload = email ? { email } : { phone };
        await apiRequest('/api/auth/resend-otp', {
          method: 'POST',
          body: resendPayload
        }).catch(() => apiRequest('/api/seller/resend-otp', { method: 'POST', body: resendPayload }));
      }

      toast({
        title: "Code Resent",
        description: "A new verification code has been sent.",
      });
      setCountdown(60);
      setCanResend(false);
    } catch (error) {
      toast({
        title: "Resend Failed",
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: "destructive"
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-gray-900">Verify Your Account</h2>
        <p className="text-gray-600">
          We've sent a 6-digit verification code to:
        </p>
        <div className="flex items-center justify-center gap-4 text-sm">
          {email && (
            <div className="flex items-center gap-2 text-blue-600">
              <Mail size={16} />
              <span>{email}</span>
            </div>
          )}
          {phone && (
            <div className="flex items-center gap-2 text-blue-600">
              <Phone size={16} />
              <span>{phone}</span>
            </div>
          )}
        </div>
      </div>

      {verifyBoth ? (
        <div className="space-y-4">
          <div>
            <p className="text-sm text-gray-600 text-center mb-2">Enter Email OTP</p>
            <OTPInput length={6} value={emailOtp} onChange={setEmailOtp} />
          </div>
          <div>
            <p className="text-sm text-gray-600 text-center mb-2">Enter Phone OTP</p>
            <OTPInput length={6} value={phoneOtp} onChange={setPhoneOtp} />
          </div>
        </div>
      ) : (
        <div>
          <p className="text-sm text-gray-600 text-center mb-4">Enter OTP</p>
          <OTPInput length={6} value={otp} onChange={setOtp} />
        </div>
      )}

      <div className="flex gap-4">
        <button onClick={handleVerify} disabled={isSubmitting} className="flex-1 bg-blue-600 text-white rounded px-4 py-2 disabled:opacity-50">
          {isSubmitting ? 'Verifying...' : 'Verify Account'}
        </button>
      </div>

      <div className="flex items-center justify-between text-sm">
        <button
          onClick={handleResend}
          disabled={!canResend}
          className="text-blue-600 disabled:text-gray-400 hover:underline"
        >
          {canResend ? 'Resend Code' : `Resend in ${countdown}s`}
        </button>

        <button
          onClick={() => navigate('/seller/login')}
          className="text-gray-600 hover:text-gray-900"
        >
          Back to Login
        </button>
      </div>
    </div>
  );
};
