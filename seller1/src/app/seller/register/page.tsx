import { Suspense } from 'react';
import SellerRegistrationPage from '@/views/sellerloginragistration/SellerRegistrationPage';
import { PageLoader } from '@/app/_components/page-loader';

export default function SellerRegisterRoutePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <SellerRegistrationPage />
    </Suspense>
  );
}
