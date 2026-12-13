'use client';

import React from 'react';
import { Helmet } from 'react-helmet-async';
import Link from 'next/link';
import { SellerLoginForm } from '@/components/forms/SellerLoginForm';
import { SellerAuthLayout } from '@/components/layout/SellerAuthLayout';

interface SellerLoginPageProps {}

const SellerLoginPage: React.FC<SellerLoginPageProps> = () => {
  return (
    <>
      <Helmet>
        <title>Seller Login - Access Your Dashboard | OpenedTrade Seller Hub</title>
        <meta
          name="description"
          content="Sign in to your OpenedTrade seller account to manage your products, orders, services, and payouts."
        />
      </Helmet>

      <SellerAuthLayout
        title="Seller Login"
        subtitle="Sign in to manage your storefront, inventory, and orders."
        maxWidthClass="max-w-2xl mx-auto lg:mx-0"
        topActionLabel="Register as Seller"
        topActionTo="/seller/register"
      >
        <SellerLoginForm />

        <div className="mt-6 text-center">
          <p className="text-sm text-slate-600">
            Don&apos;t have an account?{' '}
            <Link
              href="/seller/register"
              className="font-semibold text-amber-600 transition-colors hover:text-amber-700 hover:underline"
            >
              Register as a seller
            </Link>
          </p>
        </div>
      </SellerAuthLayout>
    </>
  );
};

export default SellerLoginPage;
