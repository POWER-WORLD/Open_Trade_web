import { Suspense } from 'react';
import OTPVerificationPage from '@/views/sellerloginragistration/OTPVerificationPage';
import { PageLoader } from '@/app/_components/page-loader';

export default function SellerVerifyRoutePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <OTPVerificationPage />
    </Suspense>
  );
}
