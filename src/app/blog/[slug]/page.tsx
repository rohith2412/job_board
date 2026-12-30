import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import EmailsCta from "@/components/EmailsCta";
import { getPost, getAllPosts, type BlogPost } from "@/lib/blog";
import { relatedEmailGuides } from "@/lib/blog-guides-emails";
import { jsonLd } from "@/lib/post-seo";

export const instant = false;

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  const title = post.seoTitle ?? post.title;
  return {
    title: `${title} | Reblet`,
    description: post.description,
    keywords: post.keywords,
    openGraph: {
      title,
      description: post.description,
      type: "article",
      url: `https://www.reblet.com/blog/${post.slug}`,
      siteName: "Reblet",
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
    },
    twitter: {
      card: "summary",
      title,
      description: post.description,
    },
    alternates: {
      canonical: `https://www.reblet.com/blog/${post.slug}`,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const related = relatedEmailGuides(slug);

  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      {structuredData(post).map((data, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
      ))}
      <article className="mx-auto max-w-2xl px-6 py-16">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600 transition-colors mb-8 dark:text-zinc-500 dark:hover:text-zinc-300"
        >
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
            <path d="M19 12H5" />
            <path d="M12 19l-7-7 7-7" />
          </svg>
          Back to blog
        </Link>

        <header className="mb-10">
          <time className="text-sm text-gray-400 dark:text-zinc-500">
            {new Date(post.date).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </time>
          <span className="text-sm text-gray-300 mx-2 dark:text-zinc-600">·</span>
          <span className="text-sm text-gray-400 dark:text-zinc-500">{post.readTime}</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight mt-3 leading-tight dark:text-zinc-100">
            {post.title}
          </h1>
        </header>

        <div className="prose prose-gray max-w-none prose-headings:font-semibold prose-headings:tracking-tight prose-h2:text-xl prose-h2:mt-10 prose-h2:mb-4 prose-h3:text-lg prose-h3:mt-8 prose-h3:mb-3 prose-p:text-gray-600 prose-p:leading-relaxed prose-li:text-gray-600 prose-a:text-green-600 prose-a:no-underline hover:prose-a:underline prose-strong:text-gray-900 prose-table:text-sm dark:prose-invert dark:prose-p:text-zinc-400 dark:prose-li:text-zinc-400 dark:prose-strong:text-zinc-100 dark:prose-a:text-green-400">
          <BlogContent content={post.content} />
          {post.faqs?.length ? (
            <section aria-labelledby="faq">
              <h2 id="faq">Frequently asked questions</h2>
              {post.faqs.map((f) => (
                <div key={f.q}>
                  <h3>{f.q}</h3>
                  <p dangerouslySetInnerHTML={{ __html: renderInline(f.a) }} />
                </div>
              ))}
            </section>
          ) : null}
        </div>

        {related.length > 0 && (
          <nav aria-labelledby="more" className="mt-14">
            <h2 id="more" className="text-lg font-semibold tracking-tight text-gray-900 dark:text-zinc-100">
              More on emailing employers
            </h2>
            <ul className="mt-3 divide-y divide-gray-100 dark:divide-white/10">
              {related.map((g) => (
                <li key={g.slug}>
                  <Link href={`/blog/${g.slug}`} prefetch={false} className="block py-3 text-[15px] text-gray-700 hover:text-green-600 dark:text-zinc-300 dark:hover:text-green-400">
                    {g.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="mt-16 pt-8 border-t border-gray-100 dark:border-white/10">
          <p className="text-gray-500 text-sm dark:text-zinc-400">
            Currently looking?{" "}
            <Link href="/jobs" className="text-green-600 font-medium hover:underline dark:text-green-400">
              Check out what's posted on Reblet
            </Link>
          </p>
        </div>
      </article>
    </main>
  );
}

const SITE = "https://www.reblet.com";

// Plain text for structured data: markdown links keep their words, bold markers go.
function plain(text: string) {
  return text.replace(/\[([^[\]]+)\]\((.+?)\)/g, "$1").replace(/\*\*(.+?)\*\*/g, "$1");
}

// Article and breadcrumb data for every post, plus FAQPage data when the post answers questions.
function structuredData(post: BlogPost): object[] {
  const url = `${SITE}/blog/${post.slug}`;
  const publisher = { "@type": "Organization", name: "Reblet", url: SITE, logo: { "@type": "ImageObject", url: `${SITE}/favicon.png` } };
  const data: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.description,
      datePublished: post.date,
      dateModified: post.updated ?? post.date,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      url,
      inLanguage: "en",
      author: { "@type": "Organization", name: "Reblet", url: SITE },
      publisher,
      image: `${SITE}/favicon.png`,
      ...(post.keywords?.length ? { keywords: post.keywords.join(", ") } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Blog", item: `${SITE}/blog` },
        { "@type": "ListItem", position: 2, name: post.title, item: url },
      ],
    },
  ];
  if (post.faqs?.length) {
    data.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: post.faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: plain(f.a) },
      })),
    });
  }
  return data;
}

function BlogContent({ content }: { content: string }) {
  const blocks = content.split("\n\n");
  const elements: React.ReactNode[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i].trim();
    if (!block) continue;

    if (block.startsWith("## ")) {
      elements.push(<h2 key={i}>{block.slice(3)}</h2>);
    } else if (block.startsWith("### ")) {
      elements.push(<h3 key={i}>{block.slice(4)}</h3>);
    } else if (block.startsWith("| ")) {
      const rows = block.split("\n").filter((r) => !r.match(/^\|[\s-|]+\|$/));
      const headerCells = rows[0]
        ?.split("|")
        .filter(Boolean)
        .map((c) => c.trim());
      const bodyRows = rows.slice(1);
      elements.push(
        <div key={i} className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                {headerCells?.map((cell, ci) => (
                  <th key={ci}>{cell}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((row, ri) => (
                <tr key={ri}>
                  {row
                    .split("|")
                    .filter(Boolean)
                    .map((cell, ci) => (
                      <td key={ci}>{cell.trim()}</td>
                    ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    } else if (block === "[[emails]]") {
      elements.push(
        <Suspense key={i} fallback={null}>
          <EmailsCta />
        </Suspense>
      );
    } else if (block.startsWith(">")) {
      // An email to copy: lines starting ">", with a bare ">" between its paragraphs.
      const paragraphs = block.split("\n").map((l) => l.replace(/^>\s?/, "")).join("\n").split("\n\n");
      elements.push(
        <blockquote key={i} className="not-prose my-6 space-y-3 border-l-2 border-green-600 bg-gray-50 px-5 py-4 text-[15px] leading-relaxed text-gray-700 dark:border-green-400 dark:bg-white/5 dark:text-zinc-300">
          {paragraphs.map((p, pi) => (
            <p key={pi} className="whitespace-pre-line" dangerouslySetInnerHTML={{ __html: renderInline(p) }} />
          ))}
        </blockquote>
      );
    } else if (block.startsWith("- ") || /^\d+\. /.test(block)) {
      // A list can carry on the count of the one before it.
      const first = parseInt(block, 10);
      const isOrdered = !Number.isNaN(first);
      const items = block.split("\n").map((line) =>
        line.replace(/^(?:-|\d+[.)])\s*/, "")
      );
      const Tag = isOrdered ? "ol" : "ul";
      elements.push(
        <Tag key={i} {...(isOrdered && first !== 1 && { start: first })}>
          {items.map((item, li) => (
            <li key={li} dangerouslySetInnerHTML={{ __html: renderInline(item) }} />
          ))}
        </Tag>
      );
    } else {
      elements.push(
        <p key={i} dangerouslySetInnerHTML={{ __html: renderInline(block) }} />
      );
    }
  }

  return <>{elements}</>;
}

function renderInline(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^[\]]+)\]\((.+?)\)/g, '<a href="$2">$1</a>');
}
