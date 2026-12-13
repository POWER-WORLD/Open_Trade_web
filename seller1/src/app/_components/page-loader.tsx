'use client';

import { LoadingSpinner } from '@/components/ui/loading-spinner';

export function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <LoadingSpinner size="lg" />
    </div>
  );
}

export default PageLoader;
