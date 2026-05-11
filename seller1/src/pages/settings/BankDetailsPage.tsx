import React from 'react';
import dynamic from 'next/dynamic';

const BankDetailsPage = dynamic(() => import('@/components/settings/BankDetailsPage').then((mod) => mod.BankDetailsPage), {
  ssr: false
});

const BankDetailsPageRoute: React.FC = () => <BankDetailsPage />;

export default BankDetailsPageRoute;
