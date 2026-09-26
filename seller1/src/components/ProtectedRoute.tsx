'use client';

import React, { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

interface ProtectedRouteProps {
  children: ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, loading, currentUser } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoadingSpinner size="xl" className="w-12 h-12" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/seller/login" replace />;
  }

  const isVerified = Boolean(
    currentUser?.email_verified ||
    currentUser?.emailVerified ||
    currentUser?.phone_verified ||
    currentUser?.phoneVerified ||
    currentUser?.seller_verification_status === 'verified' ||
    currentUser?.verification_status === 'verified'
  );
  if (!isVerified) {
    return (
      <Navigate
        to="/seller/verify"
        state={{
          email: currentUser?.email || currentUser?.seller_email
        }}
        replace
      />
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;
