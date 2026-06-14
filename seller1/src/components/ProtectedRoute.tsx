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

  const isVerified = currentUser?.email_verified || currentUser?.phone_verified;
  if (!isVerified) {
    return (
      <Navigate
        to="/seller/verify"
        state={{
          email: currentUser?.email,
          phone: currentUser?.phone
        }}
        replace
      />
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;
