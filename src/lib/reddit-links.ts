// Links for Reddit drafts, safe to use in the browser (no database code).
export type RedditDraftInput = { subreddit: string; title: string; body: string };

export const rulesUrl = (subreddit: string) => `https://www.reddit.com/r/${subreddit}/about/rules`;

// Reddit's own post form with the title and text filled in. The admin checks it there and presses Post.
export function redditSubmitUrl(d: RedditDraftInput) {
  const q = new URLSearchParams({ type: "TEXT", title: d.title, text: d.body });
  return `https://www.reddit.com/r/${d.subreddit}/submit?${q.toString()}`;
}
