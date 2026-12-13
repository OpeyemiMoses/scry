export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div className={`scry-skeleton rounded-[12px] ${className}`} aria-hidden="true" />;
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="rounded-[20px] border border-[#E6EAE7] bg-white p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-10 w-10 rounded-full" />
          <div className="space-y-2">
            <SkeletonBlock className="h-3.5 w-28" />
            <SkeletonBlock className="h-2.5 w-16" />
          </div>
        </div>
        <SkeletonBlock className="h-6 w-16 rounded-lg" />
      </div>
      <div className="space-y-2.5 pt-1">
        {Array.from({ length: lines }).map((_, idx) => (
          <SkeletonBlock
            key={idx}
            className={`h-3 ${idx === lines - 1 ? 'w-2/3' : 'w-full'}`}
          />
        ))}
      </div>
    </div>
  );
}

export function SkeletonMarketGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} lines={2} />
      ))}
    </div>
  );
}

export function SkeletonChart() {
  return (
    <div className="rounded-[20px] border border-[#E6EAE7] bg-white p-5 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-28" />
          <SkeletonBlock className="h-5 w-40" />
        </div>
        <SkeletonBlock className="h-9 w-44 rounded-[12px]" />
      </div>
      <SkeletonBlock className="h-[250px] w-full rounded-[16px]" />
      <div className="flex items-center justify-between pt-1">
        <SkeletonBlock className="h-4 w-36" />
        <SkeletonBlock className="h-3 w-24" />
      </div>
    </div>
  );
}

export function SkeletonDossierList({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-[20px] border border-[#E6EAE7] bg-white p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <SkeletonBlock className="h-7 w-7 rounded-full" />
            <SkeletonBlock className="h-5 w-24 rounded-md" />
            <SkeletonBlock className="h-5 w-20 rounded-md" />
          </div>
          <SkeletonBlock className="h-5 w-3/4" />
          <SkeletonBlock className="h-3.5 w-full" />
          <SkeletonBlock className="h-3.5 w-5/6" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonSidebar({ collapsed = false }: { collapsed?: boolean }) {
  const groups = [5, 6, 5];
  return (
    <div className="space-y-6 px-2.5 py-3" aria-hidden="true">
      {groups.map((count, gIdx) => (
        <div key={gIdx} className="space-y-2">
          {!collapsed && <SkeletonBlock className="mx-2.5 h-2.5 w-20 rounded-md" />}
          <div className="space-y-1.5">
            {Array.from({ length: count }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-2.5 py-1.5">
                <SkeletonBlock className="h-4 w-4 shrink-0 rounded-md" />
                {!collapsed && (
                  <SkeletonBlock
                    className={`h-3 rounded-md ${i % 2 === 0 ? 'w-28' : 'w-24'}`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonDashboard() {
  return (
    <div className="space-y-6">
      {/* Welcome Banner Skeleton */}
      <div className="rounded-[24px] border border-[#E6EAE7] bg-white p-7 space-y-4">
        <SkeletonBlock className="h-3.5 w-44" />
        <SkeletonBlock className="h-8 w-80 max-w-full" />
        <SkeletonBlock className="h-4 w-[520px] max-w-full" />
        <div className="flex gap-3 pt-2">
          <SkeletonBlock className="h-11 w-44 rounded-[15px]" />
          <SkeletonBlock className="h-11 w-36 rounded-[15px]" />
        </div>
      </div>

      {/* 4 Market Cards Skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonCard key={i} lines={1} />
        ))}
      </div>

      {/* Quick Inquiry + Chart Skeleton */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <SkeletonCard lines={5} />
        <SkeletonChart />
      </div>

      {/* Bottom 2-column Grid Skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <SkeletonDossierList count={3} />
        <div className="space-y-6">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
        </div>
      </div>
    </div>
  );
}
