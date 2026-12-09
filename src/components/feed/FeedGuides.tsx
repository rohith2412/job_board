import Link from "next/link";
import { getAllPosts } from "@/lib/blog";

// The newest blog guides, rendered on the server so the links are in the feed's HTML for search engines.
export default function FeedGuides({ count = 6 }: { count?: number }) {
  const posts = getAllPosts().slice(0, count);
  if (!posts.length) return null;
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-100 dark:border-zinc-800">
      <h2 className="px-4 pb-1 pt-3 text-lg font-extrabold">Guides</h2>
      <ul>
        {posts.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} className="block px-4 py-2.5 transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
              <span className="line-clamp-2 text-sm font-semibold leading-snug">{p.title}</span>
              <span className="mt-0.5 block text-xs text-gray-500 dark:text-zinc-400">{p.readTime}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/blog" className="block px-4 py-3 text-sm font-medium text-[#1d9bf0] hover:bg-gray-50 dark:hover:bg-white/5">
        All guides
      </Link>
    </section>
  );
}
