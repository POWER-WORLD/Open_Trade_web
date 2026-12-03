'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AppIcon } from "@/components/ui/AppIcon";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalErrorPage({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log safe error representation for client telemetry
    console.error('[Storefront Error Boundary]', error);
  }, [error]);

  const isNetworkOrDatabaseError =
    error.message?.toLowerCase().includes('database') ||
    error.message?.toLowerCase().includes('unavailable') ||
    error.message?.toLowerCase().includes('connect') ||
    error.message?.toLowerCase().includes('fetch');

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6 bg-slate-50/50">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-8 ring-amber-50/50">
          <AppIcon name="triangle-exclamation" className="text-2xl" />
        </div>

        <h2 className="mt-6 text-xl font-bold text-slate-900">
          {isNetworkOrDatabaseError ? 'Marketplace Temporarily Unavailable' : 'Something Went Wrong'}
        </h2>

        <p className="mt-2 text-sm text-slate-500 leading-relaxed">
          {isNetworkOrDatabaseError
            ? 'We are experiencing temporary connectivity issues with the catalog database. Please retry shortly.'
            : error.message || 'An unexpected error occurred while loading this page. Please try again.'}
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex flex-1 items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer"
          >
            <AppIcon name="rotate-right" className="mr-2" aria-hidden="true" />
            Try Again
          </button>

          <Link
            href="/"
            className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            Back to Home
          </Link>
        </div>

        {error.digest && (
          <p className="mt-6 text-[11px] font-mono text-slate-400">
            Error Ref: {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}
