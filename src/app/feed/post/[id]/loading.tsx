import FeedHeader from "@/components/feed/FeedHeader";

const bar = "rounded-full bg-gray-200 dark:bg-zinc-800";
const soft = "rounded-full bg-gray-100 dark:bg-zinc-800/70";

// Shown the moment a post is tapped, in the shape of the post page, while the post and its comments load.
export default function PostLoading() {
  return (
    <main className="min-h-screen w-full">
      <FeedHeader title="Post" titleAs="p" back />
      <div aria-hidden="true" className="animate-pulse">
        {/* The post */}
        <div className="border-b border-gray-100 px-4 pt-4 pb-3 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 shrink-0 rounded-full bg-gray-200 dark:bg-zinc-800" />
            <div className="flex-1 space-y-2">
              <div className={`h-3 w-36 ${bar}`} />
              <div className={`h-2.5 w-24 ${soft}`} />
            </div>
          </div>
          <div className="mt-4 space-y-2.5">
            <div className={`h-3.5 w-3/4 ${bar}`} />
            <div className={`h-3 w-full ${soft}`} />
            <div className={`h-3 w-full ${soft}`} />
            <div className={`h-3 w-11/12 ${soft}`} />
            <div className={`h-3 w-2/3 ${soft}`} />
          </div>
          <div className="mt-5 flex gap-6 border-t border-gray-100 pt-3 dark:border-zinc-800">
            <div className={`h-4 w-12 ${soft}`} />
            <div className={`h-4 w-12 ${soft}`} />
            <div className={`h-4 w-12 ${soft}`} />
          </div>
        </div>

        {/* The comment box and a few comments */}
        <div className="px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 shrink-0 rounded-full bg-gray-200 dark:bg-zinc-800" />
            <div className="h-10 flex-1 rounded-2xl bg-gray-100 dark:bg-zinc-800/70" />
          </div>
          <div className="mt-6 space-y-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-3">
                <div className="h-8 w-8 shrink-0 rounded-full bg-gray-200 dark:bg-zinc-800" />
                <div className="flex-1 space-y-2">
                  <div className={`h-2.5 w-28 ${bar}`} />
                  <div className={`h-2.5 w-full ${soft}`} />
                  <div className={`h-2.5 ${i === 1 ? "w-1/2" : "w-4/5"} ${soft}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only" role="status">
        Loading post
      </span>
    </main>
  );
}
