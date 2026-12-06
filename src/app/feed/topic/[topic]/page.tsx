import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FeedHeader from "@/components/feed/FeedHeader";
import FeedList from "@/components/feed/FeedList";
import { getTopicPage, jsonLd, postHeadline, postUrl, topicUrl, SITE_URL } from "@/lib/post-seo";
import { TOPICS, topicOf, type Topic } from "@/lib/topics";

// Topic pages are rendered per request so new posts show up straight away.
export const instant = false;

// What each topic page is called in search results.
const HEADLINES: Record<Topic, string> = {
  resources: "Study Material & Resources for SWE Interviews",
  offer: "SWE Internship & New Grad Offers",
  interview: "SWE Interview Experiences",
  oa: "Online Assessment (OA) Experiences & Tips",
  question: "Questions About Breaking Into Tech",
  rejection: "Rejections & Lessons From SWE Recruiting",
  resume: "SWE Resume Reviews & Tips",
  win: "Wins From Students & Tech Professionals",
};

// The button that opens the composer with this topic picked.
const CTA: Record<Topic, string> = {
  resources: "Share a resource",
  offer: "Share your offer",
  interview: "Share your interview",
  oa: "Share your OA",
  question: "Ask a question",
  rejection: "Share your story",
  resume: "Share your resume",
  win: "Share a win",
};

export async function generateMetadata({ params }: PageProps<"/feed/topic/[topic]">): Promise<Metadata> {
  const topic = topicOf((await params).topic);
  if (!topic) return { title: "Topic not found | Reblet", robots: { index: false } };
  const { indexable } = await getTopicPage(topic.value);
  const title = `${HEADLINES[topic.value]} | Reblet`;
  return {
    title: { absolute: title },
    description: topic.about,
    alternates: { canonical: `/feed/topic/${topic.value}` },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: "website", url: topicUrl(topic.value), siteName: "Reblet", title: HEADLINES[topic.value], description: topic.about },
    twitter: { card: "summary", title: HEADLINES[topic.value], description: topic.about },
  };
}

export default async function TopicPage({ params }: PageProps<"/feed/topic/[topic]">) {
  const topic = topicOf((await params).topic);
  if (!topic) notFound();
  const { posts, signedIn } = await getTopicPage(topic.value);
  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: HEADLINES[topic.value],
      description: topic.about,
      url: topicUrl(topic.value),
      isPartOf: { "@type": "WebSite", name: "Reblet", url: SITE_URL },
      ...(posts.length
        ? {
            mainEntity: {
              "@type": "ItemList",
              itemListElement: posts.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: postUrl(p.id), name: postHeadline(p) })),
            },
          }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Feed", item: `${SITE_URL}/feed` },
        { "@type": "ListItem", position: 2, name: topic.label, item: topicUrl(topic.value) },
      ],
    },
  ];

  return (
    <main className="min-h-screen w-full">
      {structured.map((data, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
      ))}
      <FeedHeader title={topic.label} back />
      <section className="border-b border-gray-100 px-4 py-5 dark:border-zinc-800">
        <h2 className="text-[22px] font-extrabold leading-tight tracking-tight text-balance">{HEADLINES[topic.value]}</h2>
        <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-gray-600 dark:text-zinc-400">{topic.about}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link
            href={`/feed?topic=${topic.value}`}
            className="rounded-full bg-gray-900 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-black dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            {CTA[topic.value]}
          </Link>
        </div>
        <nav aria-label="Other topics" className="mt-5 flex flex-wrap gap-1.5">
          {TOPICS.filter((t) => t.value !== topic.value).map((t) => (
            <Link
              key={t.value}
              href={`/feed/topic/${t.value}`}
              className="rounded-full border border-gray-200 px-3 py-1 text-[13px] font-semibold text-gray-700 transition-colors hover:bg-gray-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-white/10"
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </section>
      <FeedList
        query={{ topic: topic.value, sort: "new" }}
        signedIn={signedIn}
        fresh={posts}
        empty={
          <div>
            <p className="font-semibold">Nothing here yet</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">Be the first to post in {topic.label}.</p>
          </div>
        }
      />
    </main>
  );
}
