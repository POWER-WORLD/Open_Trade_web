"use client";

import type { ReactNode } from 'react';
import { memo, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

import { useAuthContext } from '@/contexts/AuthContext';
import { setAuthNotice, setRedirectAfterLogin } from '@/services/auth';
import { UserProfileSkeleton } from '@/components/ui/SkeletonLoader';

type RequireAuthProps = {
  children: ReactNode;
};

export const RequireAuth = memo(function RequireAuth({ children }: RequireAuthProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { token, loading } = useAuthContext();

  useEffect(() => {
    if (!loading && !token) {
      const redirectPath = pathname || '/';
      setRedirectAfterLogin(redirectPath);
      setAuthNotice('Please login to continue');
      router.replace(`/login?redirectAfterLogin=${encodeURIComponent(redirectPath)}`);
    }
  }, [loading, token, pathname, router]);

  if (loading || !token) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-8">
        <UserProfileSkeleton />
      </div>
    );
  }

  return <>{children}</>;
});

RequireAuth.displayName = "RequireAuth";
