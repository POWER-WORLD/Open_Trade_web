import React from 'react';
import { PageHeader } from '@/components/common/PageHeader';

const DashboardStatsPage: React.FC = () => {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Dashboard Overview"
        subtitle="Welcome back! Here is a summary of your seller account."
        variant="gradient"
        breadcrumbs={[
          { label: 'Home', href: '/seller' },
          { label: 'Dashboard' }
        ]}
      />
    </div>
  );
};

export default DashboardStatsPage;
