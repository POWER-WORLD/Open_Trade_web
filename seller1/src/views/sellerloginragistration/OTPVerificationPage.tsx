'use client';

import React from 'react';
import { Helmet } from 'react-helmet-async';
import { OTPVerification } from '@/components/OTPVerification';
import { SellerAuthLayout } from '@/components/layout/SellerAuthLayout';

interface OTPVerificationPageProps {}

const OTPVerificationPage: React.FC<OTPVerificationPageProps> = () => {
  return (
    <>
      <Helmet>
        <title>Verify Your Email - OTP Verification | OpenedTrade Seller Hub</title>
        <meta
          name="description"
          content="Enter the verification code sent to your email to complete your OpenedTrade seller registration."
        />
      </Helmet>

      <SellerAuthLayout
        title="Verification"
        subtitle="Confirm your email address to activate your seller account."
        maxWidthClass="max-w-2xl mx-auto lg:mx-0"
        topActionLabel="Back to Login"
        topActionTo="/seller/login"
      >
        <OTPVerification />
      </SellerAuthLayout>
    </>
  );
};

export default OTPVerificationPage;
