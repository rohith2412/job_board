import { HeaderSkeleton, LoadingStatus, PostListSkeleton, bar, soft } from "@/components/feed/Skeletons";

// Shown the moment a topic is opened, in the shape of the topic page, while its posts load.
export default function TopicLoading() {
  return (
    <main className="min-h-screen w-full">
      <HeaderSkeleton />
      <section aria-hidden="true" className="animate-pulse border-b border-gray-100 px-4 py-5 dark:border-zinc-800">
        <div className={`h-6 w-3/4 ${bar}`} />
        <div className="mt-3 space-y-2">
          <div className={`h-3 w-full max-w-[62ch] ${soft}`} />
          <div className={`h-3 w-2/3 max-w-[62ch] ${soft}`} />
        </div>
        <div className="mt-4 h-9 w-32 rounded-full bg-gray-200 dark:bg-zinc-800" />
        <div className="mt-5 flex flex-wrap gap-1.5">
          {[16, 20, 14, 24, 18, 16, 20].map((w, i) => (
            <div key={i} className="h-7 rounded-full border border-gray-200 dark:border-zinc-800" style={{ width: `${w * 4}px` }} />
          ))}
        </div>
      </section>
      <PostListSkeleton />
      <LoadingStatus label="Loading posts" />
    </main>
  );
}
