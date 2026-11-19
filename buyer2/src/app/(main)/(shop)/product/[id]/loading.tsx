/**
 * ProductDetailLoading — Accessible, zero-CLS skeleton layout for product/[id].
 * Mimics the exact 2-column desktop layout (sticky gallery + purchase summary)
 * and single-column mobile view to eliminate cumulative layout shift.
 */
export default function ProductDetailLoading() {
  return (
    <section
      role="status"
      aria-label="Loading product details..."
      aria-live="polite"
      className="min-h-screen border-y border-slate-200 bg-gradient-to-b from-slate-50 via-white to-slate-50 animate-pulse"
    >
      <div className="mx-auto w-full max-w-[1920px] px-3 py-4 sm:px-4 sm:py-6 lg:px-6 xl:px-8 space-y-6">
        
        {/* Top Breadcrumb Skeleton */}
        <div className="flex items-center justify-between">
          <div className="h-9 w-36 rounded-xl bg-slate-200" />
          <div className="h-4 w-28 rounded-md bg-slate-200" />
        </div>

        {/* 2-Column Responsive Layout */}
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8 lg:items-start">
          
          {/* Left Column: Media Gallery Skeleton */}
          <div className="lg:col-span-7 xl:col-span-7 space-y-4">
            <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[5.5rem_minmax(0,1fr)] lg:gap-4 xl:grid-cols-[6.5rem_minmax(0,1fr)]">
              {/* Thumbnails */}
              <div className="order-2 flex gap-2 overflow-hidden lg:order-1 lg:flex-col">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="aspect-square w-16 shrink-0 rounded-xl bg-slate-200 sm:w-20 lg:w-full" />
                ))}
              </div>
              {/* Main Image Stage */}
              <div className="order-1 aspect-[4/3] w-full rounded-2xl bg-slate-200 lg:order-2 sm:aspect-[16/11] max-h-[520px]" />
            </div>

            {/* Guarantee Box Skeleton */}
            <div className="hidden lg:grid grid-cols-3 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4">
              <div className="h-10 rounded-lg bg-slate-100" />
              <div className="h-10 rounded-lg bg-slate-100" />
              <div className="h-10 rounded-lg bg-slate-100" />
            </div>
          </div>

          {/* Right Column: Purchase Summary Card Skeleton */}
          <div className="lg:col-span-5 xl:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm sm:p-6">
              <div className="h-4 w-24 rounded bg-slate-200" />
              <div className="h-8 w-3/4 rounded-lg bg-slate-200" />
              <div className="h-4 w-full rounded bg-slate-100" />
              <div className="h-4 w-2/3 rounded bg-slate-100" />
              
              {/* Price Banner */}
              <div className="h-20 w-full rounded-xl bg-slate-100" />

              {/* Stock Indicator */}
              <div className="h-10 w-full rounded-xl bg-slate-100" />

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="h-12 rounded-xl bg-slate-300" />
                <div className="h-12 rounded-xl bg-slate-200" />
              </div>

              {/* Secondary Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <div className="h-10 rounded-xl bg-slate-100" />
                <div className="h-10 rounded-xl bg-slate-100" />
              </div>
            </div>

            {/* Seller Info Skeleton */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-slate-200" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-4 w-32 rounded bg-slate-200" />
                  <div className="h-3 w-48 rounded bg-slate-100" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs & Content Skeletons */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
          <div className="flex gap-3 border-b border-slate-200 pb-3">
            <div className="h-9 w-28 rounded-xl bg-slate-200" />
            <div className="h-9 w-28 rounded-xl bg-slate-100" />
            <div className="h-9 w-28 rounded-xl bg-slate-100" />
          </div>
          <div className="space-y-2 pt-2">
            <div className="h-4 w-full rounded bg-slate-100" />
            <div className="h-4 w-5/6 rounded bg-slate-100" />
            <div className="h-4 w-4/6 rounded bg-slate-100" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading product details...</span>
    </section>
  );
}
