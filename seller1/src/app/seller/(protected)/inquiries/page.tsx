import { Suspense } from 'react';
import InquiriesPage from '@/views/inquiries/InquiriesPage';
import { PageLoader } from '@/app/_components/page-loader';

export default function SellerInquiriesRoutePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <InquiriesPage />
    </Suspense>
  );
}
