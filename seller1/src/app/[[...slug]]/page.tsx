'use client';

import dynamicImport from 'next/dynamic';

export const dynamic = 'force-dynamic';

const LegacySellerApp = dynamicImport(() => import('@/components/LegacySellerApp'), {
  ssr: false,
});

export default function CatchAllPage() {
  return <LegacySellerApp />;
}
