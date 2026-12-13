import { Suspense, type ReactNode } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import SellerLayout from '@/components/layout/SellerLayout';
import { PageLoader } from '@/app/_components/page-loader';

interface ProtectedSellerLayoutProps {
  children: ReactNode;
}

export default function ProtectedSellerLayout({ children }: ProtectedSellerLayoutProps) {
  return (
    <ProtectedRoute>
      <SellerLayout>
        <Suspense fallback={<PageLoader />}>{children}</Suspense>
      </SellerLayout>
    </ProtectedRoute>
  );
}
