'use client';

import React, { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import {
  NAV_STATE_KEYS,
  setNavigationState,
  type VerifyEmailNavigationState,
} from '@/lib/navigation-state';

interface ProtectedRouteProps {
  children: ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const router = useRouter();
  const { isAuthenticated, loading, currentUser } = useAuth();

  const isVerified = Boolean(
    currentUser?.email_verified ||
      currentUser?.emailVerified ||
      currentUser?.phone_verified ||
      currentUser?.phoneVerified ||
      currentUser?.seller_verification_status === 'verified' ||
      currentUser?.verification_status === 'verified'
  );

  const resolvedEmail = String(currentUser?.email || currentUser?.seller_email || '').trim();

  useEffect(() => {
    if (loading) return;

    if (!isAuthenticated) {
      router.replace('/seller/login');
      return;
    }

    if (!isVerified) {
      if (resolvedEmail) {
        setNavigationState<VerifyEmailNavigationState>(NAV_STATE_KEYS.VERIFY_EMAIL, {
          email: resolvedEmail,
        });
        router.replace(`/seller/verify?email=${encodeURIComponent(resolvedEmail)}`);
      } else {
        router.replace('/seller/verify');
      }
    }
  }, [loading, isAuthenticated, isVerified, resolvedEmail, router]);

  if (loading || !isAuthenticated || !isVerified) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoadingSpinner size="xl" className="h-12 w-12" />
      </div>
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;
