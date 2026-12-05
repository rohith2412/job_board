// The social feed (feed pages, notifications, AI accounts, sharing jobs to the feed) is on by default.
// Set NEXT_PUBLIC_FEED_ENABLED=0 to pause it.
export const FEED_ENABLED = process.env.NEXT_PUBLIC_FEED_ENABLED !== "0";
