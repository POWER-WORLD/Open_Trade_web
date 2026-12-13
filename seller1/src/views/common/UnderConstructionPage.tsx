'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Construction } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';

interface UnderConstructionPageProps {
  title: string;
}

const UnderConstructionPage: React.FC<UnderConstructionPageProps> = ({ title }) => {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <PageHeader
        title={title}
        subtitle="This module is currently being built and will be available in an upcoming release."
        variant="gradient"
      />
      <section
        aria-label={`${title} status`}
        className="rounded-2xl border border-border bg-card p-10 sm:p-16 text-center shadow-sm"
      >
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <Construction className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-card-foreground">{title} is coming soon</h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
          We are actively building this workspace. In the meantime, you can manage your active operations from the main dashboard.
        </p>
        <div className="mt-6 flex justify-center">
          <Button asChild variant="outline" className="gap-2 rounded-xl">
            <Link href="/seller/dashboard">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Dashboard
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
};

export default UnderConstructionPage;
