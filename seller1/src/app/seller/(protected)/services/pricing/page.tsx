import { Suspense } from 'react';
import ServicePricingPoliciesPage from '@/views/servicemanagement/ServicePricingPoliciesPage';
import { PageLoader } from '@/app/_components/page-loader';

export default function SellerServicePricingRoutePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ServicePricingPoliciesPage />
    </Suspense>
  );
}
