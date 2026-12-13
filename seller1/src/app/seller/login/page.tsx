import { Suspense } from 'react';
import SellerLoginPage from '@/views/sellerloginragistration/SellerLoginPage';
import { PageLoader } from '@/app/_components/page-loader';

export default function SellerLoginRoutePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <SellerLoginPage />
    </Suspense>
  );
}
