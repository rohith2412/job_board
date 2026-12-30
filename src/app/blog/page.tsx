import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog | Reblet",
  description:
    "How to email employers, internship guides, salary breakdowns and job search advice.",
  openGraph: {
    title: "Reblet Blog",
    description:
      "How to email employers, internship guides, salary breakdowns and job search advice.",
    type: "website",
    url: "https://www.reblet.com/blog",
    siteName: "Reblet",
  },
  alternates: {
    canonical: "https://www.reblet.com/blog",
  },
};

export default function BlogPage() {
  const posts = getAllPosts();

  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight dark:text-zinc-100">
          Blog
        </h1>
        <p className="text-gray-500 mt-3 text-base dark:text-zinc-400">
          Who to email and what to say, internship guides, salary breakdowns,
          and job search stuff we wish someone told us earlier.
        </p>

        <div className="mt-12 flex flex-col gap-10">
          {posts.map((post) => (
            <article key={post.slug}>
              <Link
                href={`/blog/${post.slug}`}
                className="group block"
              >
                <time className="text-sm text-gray-400 dark:text-zinc-500">
                  {new Date(post.date).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </time>
                <h2 className="text-xl font-semibold text-gray-900 mt-1 group-hover:text-green-600 transition-colors dark:text-zinc-100">
                  {post.title}
                </h2>
                <p className="text-gray-500 mt-2 text-sm leading-relaxed dark:text-zinc-400">
                  {post.description}
                </p>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-green-600 mt-3 dark:text-green-400">
                  Read more
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14" />
                    <path d="M12 5l7 7-7 7" />
                  </svg>
                </span>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
