import React from 'react';
import dynamic from 'next/dynamic';

const SecurityPage = dynamic(() => import('@/components/settings/SecurityPage').then((mod) => mod.SecurityPage), {
  ssr: false
});

const SecurityPageRoute: React.FC = () => <SecurityPage />;

export default SecurityPageRoute;
