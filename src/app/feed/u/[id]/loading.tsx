import FeedHeader from "@/components/feed/FeedHeader";
import { LoadingStatus, PostListSkeleton, bar, soft } from "@/components/feed/Skeletons";

// Shown the moment a profile is tapped, in the shape of the profile page, while the profile and its posts load.
export default function ProfileLoading() {
  return (
    <main className="min-h-screen w-full">
      <FeedHeader title="Profile" back />
      <section aria-hidden="true" className="animate-pulse px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div className="flex items-start justify-between gap-3">
            <div className="rounded-full border border-gray-200 p-1 dark:border-zinc-800">
              <div className="h-[88px] w-[88px] rounded-full bg-gray-200 dark:bg-zinc-800" />
            </div>
            <div className="flex gap-2">
              <div className="h-9 w-20 rounded-full bg-gray-100 dark:bg-zinc-800/70" />
              <div className="h-9 w-24 rounded-full bg-gray-200 dark:bg-zinc-800" />
            </div>
          </div>
          <div className="mt-4">
            <div className={`h-6 w-44 ${bar}`} />
            <div className="mt-3 space-y-2">
              <div className={`h-3 w-full max-w-prose ${soft}`} />
              <div className={`h-3 w-3/4 max-w-prose ${soft}`} />
            </div>
            <div className="mt-4 flex gap-4">
              <div className={`h-3 w-24 ${soft}`} />
              <div className={`h-3 w-28 ${soft}`} />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex flex-col items-center gap-2 rounded-2xl border border-gray-200 px-3 py-3 dark:border-zinc-800">
                  <div className={`h-5 w-8 ${bar}`} />
                  <div className={`h-2.5 w-14 ${soft}`} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <div aria-hidden="true" className="mt-3 grid animate-pulse grid-cols-2 border-b border-gray-100 dark:border-zinc-800">
        <div className="flex justify-center py-3.5">
          <div className={`h-3.5 w-16 ${bar}`} />
        </div>
        <div className="flex justify-center py-3.5">
          <div className={`h-3.5 w-16 ${soft}`} />
        </div>
      </div>
      <PostListSkeleton count={2} />
      <LoadingStatus label="Loading profile" />
    </main>
  );
}
