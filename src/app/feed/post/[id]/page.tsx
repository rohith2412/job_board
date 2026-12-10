import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPostPage, jsonLd, postDescription, postHeadline, postPreviewImages, postStructuredData, postUrl, topicUrl, SITE_URL } from "@/lib/post-seo";
import { topicOf } from "@/lib/topics";
import PostView from "./PostView";

// Each post is rendered per request from its id; nothing here can be prerendered.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/feed/post/[id]">): Promise<Metadata> {
  const { id } = await params;
  const page = await getPostPage(id);
  if (!page) return { title: "Post not found | Reblet", robots: { index: false } };
  const { post, indexable } = page;
  const title = `${postHeadline(post)} | Reblet`;
  const description = postDescription(post);
  const images = postPreviewImages(post).map((i) => ({ ...i, alt: postHeadline(post) }));
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/feed/post/${post.id}` },
    robots: indexable ? { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } : { index: false, follow: true },
    authors: [{ name: post.author.name, url: `/feed/u/${post.author.id}` }],
    openGraph: {
      type: "article",
      url: postUrl(post.id),
      siteName: "Reblet",
      title: postHeadline(post),
      description,
      publishedTime: post.createdAt,
      modifiedTime: post.editedAt ?? post.createdAt,
      authors: [`${SITE_URL}/feed/u/${post.author.id}`],
      section: topicOf(post.topic)?.label,
      ...(images.length ? { images } : {}),
    },
    // X lays the title over the bottom of the card, and the card already shows the post's words, so X gets a short
    // tag instead of the first line again. LinkedIn and search engines still read the full og/page title.
    twitter: { card: "summary_large_image", title: "Reblet", description, images: images.map((i) => i.url) },
  };
}

export default async function PostPage({ params }: PageProps<"/feed/post/[id]">) {
  const { id } = await params;
  const page = await getPostPage(id);
  if (!page) notFound();
  const { post, comments, viewer } = page;
  const topic = topicOf(post.topic);
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Feed", item: `${SITE_URL}/feed` },
      ...(topic ? [{ "@type": "ListItem", position: 2, name: topic.label, item: topicUrl(topic.value) }] : []),
      { "@type": "ListItem", position: topic ? 3 : 2, name: postHeadline(post), item: postUrl(post.id) },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(postStructuredData(post, comments)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs) }} />
      <PostView post={post} comments={comments} viewer={viewer} headline={postHeadline(post)} />
    </>
  );
}
