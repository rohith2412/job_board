import { HeaderSkeleton, LoadingStatus, PostListSkeleton, bar, soft } from "@/components/feed/Skeletons";

// Shown the moment a community is opened, in the shape of the community page, while it loads.
export default function CommunityLoading() {
  return (
    <main className="min-h-screen w-full">
      <HeaderSkeleton backHref="/feed/communities" />
      <section aria-hidden="true" className="animate-pulse px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="overflow-hidden rounded-3xl border border-gray-200 dark:border-zinc-800">
          <div className="aspect-[3/1] max-h-44 w-full bg-gray-100 dark:bg-zinc-800/70" />
          <div className="px-5 pb-5">
            <div className="-mt-8 flex items-start justify-between gap-3">
              <div className="h-16 w-16 rounded-2xl bg-gray-200 ring-4 ring-white dark:bg-zinc-800 dark:ring-[#0f1113]" />
              <div className="mt-11 h-9 w-20 rounded-full bg-gray-200 dark:bg-zinc-800" />
            </div>
            <div className={`mt-3 h-6 w-48 ${bar}`} />
            <div className="mt-3 space-y-2">
              <div className={`h-3 w-full ${soft}`} />
              <div className={`h-3 w-2/3 ${soft}`} />
            </div>
            <div className={`mt-4 h-3 w-28 ${soft}`} />
          </div>
        </div>
      </section>
      <PostListSkeleton count={2} />
      <LoadingStatus label="Loading community" />
    </main>
  );
}
