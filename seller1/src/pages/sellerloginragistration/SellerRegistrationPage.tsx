import React from 'react';
import dynamic from 'next/dynamic';
import { Helmet } from 'react-helmet-async';
const SellerRegistrationForm = dynamic(() => import('@/components/forms/SellerRegistrationForm').then((mod) => mod.SellerRegistrationForm), { ssr: false });
import { Store } from 'lucide-react';

interface SellerRegistrationPageProps {}

const SellerRegistrationPage: React.FC<SellerRegistrationPageProps> = () => {
  return (
    <>
      <Helmet>
        <title>Seller Registration - Join Our Marketplace</title>
        <meta name="description" content="Register as a seller and start selling your products or services on our marketplace platform." />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-full mb-4">
              <Store className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Become a Seller
            </h1>
            <p className="text-gray-600">
              Join thousands of sellers on our marketplace
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8">
            <SellerRegistrationForm />

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                Already have an account?{' '}
                <a href="/seller/login" className="text-blue-600 hover:text-blue-700 font-medium">
                  Sign in here
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default SellerRegistrationPage;
