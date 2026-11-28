import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { SellerLoginForm } from '@/components/forms/SellerLoginForm';
import { LogIn } from 'lucide-react';

interface SellerLoginPageProps {}

const SellerLoginPage: React.FC<SellerLoginPageProps> = () => {
  return (
    <>
      <Helmet>
        <title>Seller Login - Access Your Dashboard</title>
        <meta name="description" content="Sign in to your seller account to manage your products, orders, and business on our marketplace." />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-full mb-4">
              <LogIn className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Seller Login
            </h1>
            <p className="text-gray-600">
              Sign in to manage your business
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8">
            <SellerLoginForm />

            <div className="mt-4 text-center">
              <p className="text-sm text-gray-600">
                Don't have an account?{' '}
                <Link to="/seller/register" className="text-blue-600 hover:text-blue-700 font-medium">
                  Register as a seller
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default SellerLoginPage;
