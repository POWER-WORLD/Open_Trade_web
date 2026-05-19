export default function MainLoading() {
  return (
    <section className="mx-auto w-full max-w-[1920px] space-y-4 px-4 py-5 sm:px-6 lg:px-8">
      <div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={`marketplace-loading-${index}`} className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
        ))}
      </div>
    </section>
  );
}
