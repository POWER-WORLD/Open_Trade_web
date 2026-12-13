import { Suspense } from 'react';
import InventoryManagementPage from '@/views/inventory/InventoryManagementPage';
import { PageLoader } from '@/app/_components/page-loader';

export default function SellerInventoryRoutePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <InventoryManagementPage />
    </Suspense>
  );
}
