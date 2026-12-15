export default function TrackerLoading() {
  return (
    <main className="min-h-screen bg-white dark:bg-[#09090b]">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6" aria-busy="true">
        <div className="h-6 w-32 animate-pulse bg-gray-100 dark:bg-white/10" />
        <div className="mt-2 h-9 w-full animate-pulse bg-gray-100 dark:bg-white/10" />
        <div className="mt-3 flex gap-2">
          {[256, 80, 80, 96, 88, 112].map((w, i) => (
            <div key={i} className="h-9 animate-pulse bg-gray-100 dark:bg-white/10" style={{ width: w }} />
          ))}
        </div>
        <div className="mt-3 border border-gray-200 dark:border-white/10">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="flex h-12 items-center gap-4 border-b border-gray-100 px-3 dark:border-white/[0.06]">
              <div className="h-4 w-4 animate-pulse bg-gray-100 dark:bg-white/10" />
              <div className="h-6 w-6 animate-pulse bg-gray-100 dark:bg-white/10" />
              <div className="h-3.5 w-32 animate-pulse bg-gray-100 dark:bg-white/10" />
              <div className="h-3.5 flex-1 animate-pulse bg-gray-100 dark:bg-white/10" />
              <div className="hidden h-3.5 w-28 animate-pulse bg-gray-100 sm:block dark:bg-white/10" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
