'use client';

import React from 'react';
import { Helmet } from 'react-helmet-async';
import Link from 'next/link';
import { SellerRegistrationForm } from '@/components/forms/SellerRegistrationForm';
import { SellerAuthLayout } from '@/components/layout/SellerAuthLayout';

interface SellerRegistrationPageProps {}

const SellerRegistrationPage: React.FC<SellerRegistrationPageProps> = () => {
  return (
    <>
      <Helmet>
        <title>Seller Registration - Join OpenedTrade Seller Hub</title>
        <meta
          name="description"
          content="Register as a seller and start selling your products or services on OpenedTrade."
        />
      </Helmet>

      <SellerAuthLayout
        title="Become a Seller"
        subtitle="Set up your OpenedTrade storefront and start reaching buyers nationwide."
        maxWidthClass="max-w-2xl mx-auto lg:mx-0"
        topActionLabel="Sign In"
        topActionTo="/seller/login"
      >
        <SellerRegistrationForm />

        <div className="mt-6 text-center">
          <p className="text-sm text-slate-600">
            Already have an account?{' '}
            <Link
              href="/seller/login"
              className="font-semibold text-amber-600 transition-colors hover:text-amber-700 hover:underline"
            >
              Sign in here
            </Link>
          </p>
        </div>
      </SellerAuthLayout>
    </>
  );
};

export default SellerRegistrationPage;
