export default function DashboardLoading() {
  return (
    <div className="w-full space-y-6 animate-pulse">
      {/* Top form / header panel skeleton */}
      <div className="panel p-6 space-y-4">
        <div className="h-5 w-40 rounded bg-raised" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-10 rounded-lg bg-raised md:col-span-2" />
          <div className="h-10 rounded-lg bg-raised" />
          <div className="h-10 rounded-lg bg-raised" />
          <div className="h-10 rounded-lg bg-raised" />
          <div className="h-10 rounded-lg bg-raised" />
        </div>
      </div>

      {/* Filter bar skeleton */}
      <div className="flex items-center gap-2">
        <div className="h-8 w-16 rounded-lg bg-panel border border-line" />
        <div className="h-8 w-20 rounded-lg bg-panel border border-line" />
        <div className="h-8 w-24 rounded-lg bg-panel border border-line" />
        <div className="h-8 w-20 rounded-lg bg-panel border border-line" />
      </div>

      {/* Table / list rows skeleton */}
      <div className="panel overflow-hidden divide-y divide-line">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="h-4 w-1/3 rounded bg-raised" />
              <div className="h-3 w-1/2 rounded bg-raised/70" />
            </div>
            <div className="h-7 w-24 rounded-lg bg-raised" />
          </div>
        ))}
      </div>
    </div>
  );
}