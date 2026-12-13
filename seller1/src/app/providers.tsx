'use client';

import type { ReactNode } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/contexts/AuthContext';
import ScrollToTop from '@/components/ScrollToTop';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <HelmetProvider>
      <AuthProvider>
        <ScrollToTop />
        {children}
        <Toaster position="top-right" />
      </AuthProvider>
    </HelmetProvider>
  );
}

export default Providers;
