export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`skeleton-shimmer rounded-md ${className}`}
      aria-hidden="true"
    />
  );
}

export function TableSkeleton({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className="divide-y divide-border-subtle" role="status" aria-label="Loading table rows">
      <span className="sr-only">Loading records...</span>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={rowIdx} className="px-4 py-3.5 flex items-center gap-4">
          {Array.from({ length: columns }).map((__, colIdx) => (
            <Skeleton
              key={colIdx}
              className={`h-4 ${
                colIdx === 0
                  ? 'w-24'
                  : colIdx === columns - 1
                  ? 'w-20 ml-auto'
                  : 'flex-1 max-w-[180px]'
              }`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function StatTileSkeleton() {
  return (
    <div className="card-surface p-4" role="status" aria-label="Loading metric">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-7 w-16 mt-2" />
          <Skeleton className="h-2.5 w-28 mt-2" />
        </div>
        <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
      </div>
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="card-surface p-5" role="status" aria-label="Loading chart">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-3 w-56 mt-2" />
      <Skeleton className="h-52 w-full mt-4 rounded-lg" />
    </div>
  );
}

export function LoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return <TableSkeleton rows={rows} columns={4} />;
}

export { ProgressRing, ProgressBar } from '../motion.tsx';
