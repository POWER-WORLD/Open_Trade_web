export default function ShopLoading() {
  return (
    <div className="space-y-6">
      <section className="h-[300px] w-full animate-pulse bg-slate-200" />
      <section className="mx-auto grid w-full max-w-[1920px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="hidden h-[520px] animate-pulse rounded-2xl bg-slate-200 lg:col-span-3 lg:block" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:col-span-9 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-[360px] animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      </section>
    </div>
  );
}

