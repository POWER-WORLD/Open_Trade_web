import React from 'react';
import dynamic from 'next/dynamic';

const DashboardContent = dynamic(() => import('@/components/dashboard/DashboardContent').then((mod) => mod.DashboardContent), {
  ssr: false
});

const DashboardContentPage: React.FC = () => <DashboardContent />;

export default DashboardContentPage;
