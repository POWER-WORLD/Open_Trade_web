import React from 'react';
import { Helmet } from 'react-helmet-async';
import { OTPVerification } from '@/components/OTPVerification';
import { ShieldCheck } from 'lucide-react';

interface OTPVerificationPageProps {}

const OTPVerificationPage: React.FC<OTPVerificationPageProps> = () => {
  return (
    <>
      <Helmet>
        <title>Verify Your Email - OTP Verification</title>
        <meta name="description" content="Enter the verification code sent to your email to complete your seller registration." />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-600 rounded-full mb-4">
              <ShieldCheck className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Verification
            </h1>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8">
            <OTPVerification />
          </div>
        </div>
      </div>
    </>
  );
};

export default OTPVerificationPage;
