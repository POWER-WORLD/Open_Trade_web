export default function ExecutorLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading service executor workspace">
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-2xl bg-slate-200" />
        <div className="h-4 w-96 max-w-full rounded-xl bg-slate-200" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="h-28 rounded-3xl border border-slate-200 bg-white p-6" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, idx) => (
          <div key={idx} className="h-52 rounded-3xl border border-slate-200 bg-white p-6" />
        ))}
      </div>
    </div>
  );
}

