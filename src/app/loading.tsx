import { T } from "@/components/ui/T";

export default function Loading() {
  return (
    <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-live="polite">
      <span className="sr-only">
        <T zh="页面加载中" en="Loading page" />
      </span>
      <div className="h-6 w-48 animate-pulse rounded-control bg-surface-sunken" />
      <div className="mt-3 h-3 w-80 animate-pulse rounded-control bg-surface-sunken" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-card border border-line bg-surface-muted" />
        ))}
      </div>
    </div>
  );
}
