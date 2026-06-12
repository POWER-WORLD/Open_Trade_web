import React from 'react';
import { PageHeader } from '@/components/common/PageHeader';

interface UnderConstructionPageProps {
  title: string;
}

const UnderConstructionPage: React.FC<UnderConstructionPageProps> = ({ title }) => {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <PageHeader
        title={title}
        subtitle="This section is currently under development."
        variant="gradient"
        breadcrumbs={[
          { label: 'Home', href: '/seller' },
          { label: title }
        ]}
      />
      <div className="rounded-3xl border border-slate-200 bg-white p-16 text-center shadow-sm">
        <p className="text-slate-500 font-medium">This page is under construction. Please check back later.</p>
      </div>
    </div>
  );
};

export default UnderConstructionPage;
