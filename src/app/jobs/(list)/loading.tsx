"use client";

// Only for /jobs itself, which is why both sit in this (list) folder. A loading screen also wraps every page in the
// folders below it, and their text then arrives hidden until a script shows it: search engines that don't run scripts
// well (Bing) would see job pages with nothing on them.
const BAR = "animate-pulse bg-gray-100 dark:bg-white/10";

export default function JobsLoading() {
  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      <div className="mx-auto min-h-screen max-w-3xl px-4 pt-6 sm:px-6 sm:pt-8 lg:max-w-6xl">
        <div className={`h-10 w-72 max-w-full ${BAR}`} />
        <div className={`mt-5 h-[95px] sm:h-[52px] ${BAR}`} />
        <div className="mt-20 flex gap-10">
          <div className={`hidden h-96 w-60 shrink-0 lg:block ${BAR}`} />
          <div className="min-w-0 flex-1 border-t-2 border-gray-200 dark:border-white/10">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex gap-4 border-b border-gray-200 py-4 dark:border-white/10">
                <div className={`h-11 w-11 shrink-0 ${BAR}`} />
                <div className="flex-1 space-y-2.5">
                  <div className={`h-4 w-3/4 ${BAR}`} />
                  <div className={`h-3.5 w-1/2 ${BAR}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
