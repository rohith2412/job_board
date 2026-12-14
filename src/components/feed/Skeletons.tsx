import Link from "next/link";

// Placeholders shown the moment a feed page is opened, in the shape of what loads into them.

export const bar = "rounded-full bg-gray-200 dark:bg-zinc-800";
export const soft = "rounded-full bg-gray-100 dark:bg-zinc-800/70";

// A post card, as FeedList shows while a page of posts loads.
export function PostCardSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-full bg-gray-200 dark:bg-zinc-800" />
        <div className="flex-1 space-y-2">
          <div className={`h-3 w-32 ${bar}`} />
          <div className={`h-2.5 w-16 ${soft}`} />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className={`h-3 w-full ${soft}`} />
        <div className={`h-3 w-4/5 ${soft}`} />
      </div>
      <div className="mt-5 h-6 border-t border-gray-100 dark:border-zinc-800" />
    </div>
  );
}

export function PostListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-3 px-3 py-3 sm:px-4">
      {Array.from({ length: count }, (_, i) => (
        <PostCardSkeleton key={i} />
      ))}
    </div>
  );
}

// Rows of people (followers, following, community members).
export function PeopleSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul aria-hidden="true" className="animate-pulse">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex items-center gap-3 px-4 py-3">
          <div className="h-11 w-11 rounded-full bg-gray-200 dark:bg-zinc-800" />
          <div className="flex-1 space-y-2">
            <div className={`h-3 w-32 ${bar}`} />
            <div className={`h-2.5 w-48 ${soft}`} />
          </div>
        </li>
      ))}
    </ul>
  );
}

// The header bar of a page whose title isn't known yet: a working back arrow and a grey title.
export function HeaderSkeleton({ backHref = "/feed", tabs = false }: { backHref?: string; tabs?: boolean }) {
  return (
    <div className="sticky top-[var(--header-h)] z-30 border-b border-gray-100 bg-white/90 backdrop-blur-md dark:border-zinc-800 dark:bg-[#09090b]/90">
      <div className="flex items-center gap-2 px-4 py-2.5">
        <Link href={backHref} aria-label={backHref === "/feed" ? "Back to feed" : "Back"} className="-ml-2 rounded-full p-1.5 text-gray-600 hover:bg-gray-100 dark:text-zinc-300 dark:hover:bg-white/10">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </Link>
        <div aria-hidden="true" className={`h-4 w-36 animate-pulse ${bar}`} />
      </div>
      {tabs && (
        <div aria-hidden="true" className="grid animate-pulse grid-cols-2">
          <div className="flex justify-center py-3.5">
            <div className={`h-3 w-24 ${bar}`} />
          </div>
          <div className="flex justify-center py-3.5">
            <div className={`h-3 w-24 ${soft}`} />
          </div>
        </div>
      )}
    </div>
  );
}

export function LoadingStatus({ label }: { label: string }) {
  return (
    <span className="sr-only" role="status">
      {label}
    </span>
  );
}
