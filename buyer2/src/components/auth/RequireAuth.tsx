"use client";

import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

import { isAuthenticated, setAuthNotice, setRedirectAfterLogin } from '@/services/auth';

type RequireAuthProps = {
  children: ReactNode;
};

export function RequireAuth({ children }: RequireAuthProps) {
  const router = useRouter();
  const pathname = usePathname();
  const authenticated = isAuthenticated();

  useEffect(() => {
    if (!authenticated) {
      const redirectPath = pathname || '/';
      setRedirectAfterLogin(redirectPath);
      setAuthNotice('Please login to continue');
      router.replace(`/login?redirectAfterLogin=${encodeURIComponent(redirectPath)}`);
    }
  }, [authenticated, pathname, router]);

  if (!authenticated) {
    return (
      <section className="mx-auto w-full max-w-[900px] px-4 py-8">
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
          Checking authentication...
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
