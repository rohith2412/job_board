import { revalidatePath, revalidateTag } from "next/cache";

// Refreshes cached pages after a change. On the site this happens at once. The job runner on the Mac
// (scripts/local-jobs.mjs) isn't part of the site, so there the changes are collected and sent to the site's
// /api/cron/refresh-pages at the end of the run.

type Pending = { paths: Set<string>; tags: Set<string> };
let pending: Pending | null = null;

// Collects refreshes from now on instead of making them (the Mac runner calls this once, at its start).
export function collectRefreshes(): Pending {
  pending = { paths: new Set(), tags: new Set() };
  return pending;
}

export function refreshPath(path: string): void {
  if (pending) {
    pending.paths.add(path);
    return;
  }
  try {
    revalidatePath(path);
  } catch {
    // Outside a request (tests, scripts) there's nothing to refresh.
  }
}

export function refreshTag(tag: string): void {
  if (pending) {
    pending.tags.add(tag);
    return;
  }
  try {
    revalidateTag(tag, "max");
  } catch {
    // Outside a request (tests, scripts) there's nothing to refresh.
  }
}
