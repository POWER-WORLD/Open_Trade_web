import { Suspense } from 'react';
import InventorySkuPage from '@/views/inventory/InventorySkuPage';
import { PageLoader } from '@/app/_components/page-loader';

export default function SellerInventorySkuRoutePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <InventorySkuPage />
    </Suspense>
  );
}
