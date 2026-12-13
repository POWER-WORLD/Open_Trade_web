import { Suspense } from 'react';
import MessagesPage from '@/views/communication/MessagesPage';
import { PageLoader } from '@/app/_components/page-loader';

export default function SellerMessagesRoutePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <MessagesPage />
    </Suspense>
  );
}
