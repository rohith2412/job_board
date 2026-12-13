import { cache } from "react";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { BOT_EMAIL, findPost, getViewer, serializePosts, type PublicPost } from "@/lib/social";
import { canModerate } from "@/lib/communities";
import { serializeComments, type CommentDoc, type PublicComment } from "@/lib/comments";
import { hiddenAiAuthors } from "@/lib/ai-content";
import { HASHTAG, extractHashtags } from "@/lib/hashtags";
import { TOPICS, topicOf } from "@/lib/topics";
import { firstYouTubeVideo, youtubeEmbedUrl, youtubeThumbnail } from "@/lib/youtube";
import { Post } from "@/models/Post";
import { PostComment } from "@/models/PostComment";
import { User } from "@/models/User";
import { loadProfile, type PublicProfile } from "@/lib/profile";

// How community posts show up in search engines: their titles and descriptions, which ones get indexed,
// their structured data, and the lists the sitemap is built from.

export const SITE_URL = "https://www.reblet.com";
const URL_RE = /https?:\/\/\S+/g;

export const postUrl = (id: string) => `${SITE_URL}/feed/post/${id}`;
export const profileUrl = (id: string) => `${SITE_URL}/feed/u/${id}`;
export const topicUrl = (value: string) => `${SITE_URL}/feed/topic/${value}`;

function clip(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–—-]+$/, "")}…`;
}

// Text without links or markdown markers (**bold**, `code`, list bullets), on one line.
const plain = (text: string) =>
  text
    .replace(URL_RE, " ")
    .replace(/\*\*|__|`+/g, "")
    .replace(/(^|\n)\s*(?:[-*•]|\d+[.)])\s+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
const wordCount = (text: string) => plain(text.replace(HASHTAG, "$1")).split(" ").filter(Boolean).length;

// The post's first line, without links: what a search result shows as the title.
export function postHeadline(post: { text: string; images: unknown[]; topic: string | null; author: { name: string } }) {
  const first = plain(post.text.split("\n").find((l) => plain(l)) ?? "");
  if (first) return clip(first, 70);
  const topic = topicOf(post.topic);
  return post.images.length ? `${topic ? `${topic.label}: photo` : "Photo"} shared by ${post.author.name}` : `${topic?.label ?? "Post"} by ${post.author.name}`;
}

export function postDescription(post: { text: string; author: { name: string } }) {
  const body = plain(post.text);
  const by = `${post.author.name} on Reblet`;
  if (!body) return `Shared by ${by}, the community for students and tech professionals.`;
  return body.length > 120 ? clip(body, 155) : `${body} · ${by}`;
}

// Only real people's posts with something to read are indexed: a few words with a link or photo (a shared
// resource), or a proper paragraph. Short chatter like "good morning" stays out of search results.
export function isIndexablePost(post: { text: string; images: unknown[] }, authorEmail?: string | null) {
  return Boolean(authorEmail && !BOT_EMAIL.test(authorEmail) && hasSubstance(post));
}

function hasSubstance(post: { text: string; images: unknown[] }) {
  const words = wordCount(post.text);
  const hasLink = URL_RE.test(post.text);
  URL_RE.lastIndex = 0;
  return words >= 15 || ((hasLink || post.images.length > 0) && words >= 5);
}

// JSON for a <script type="application/ld+json">, safe to inline in HTML.
export function jsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

const person = (u: { id: string; name: string }) => ({ "@type": "Person", name: u.name, url: profileUrl(u.id) });
const counter = (type: "LikeAction" | "CommentAction", count: number) => ({
  "@type": "InteractionCounter",
  interactionType: `https://schema.org/${type}`,
  userInteractionCount: count,
});

// schema.org DiscussionForumPosting: how Google recognises a forum thread and its replies.
export function postStructuredData(post: PublicPost, comments: PublicComment[]) {
  const top = comments.filter((c) => !c.parentId).slice(0, 30);
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id).slice(0, 10);
  const comment = (c: PublicComment): Record<string, unknown> => ({
    "@type": "Comment",
    text: c.text,
    datePublished: c.createdAt,
    author: person(c.author),
    interactionStatistic: counter("LikeAction", c.likeCount),
  });
  const links = post.text.match(URL_RE) ?? [];
  const topic = topicOf(post.topic);
  const video = firstYouTubeVideo(post.text);
  return {
    "@context": "https://schema.org",
    "@type": "DiscussionForumPosting",
    "@id": postUrl(post.id),
    url: postUrl(post.id),
    mainEntityOfPage: postUrl(post.id),
    headline: postHeadline(post),
    text: post.text || undefined,
    datePublished: post.createdAt,
    dateModified: post.editedAt ?? post.createdAt,
    author: person(post.author),
    ...(post.images.length ? { image: post.images.map((i) => i.url) } : {}),
    ...(video
      ? {
          video: {
            "@type": "VideoObject",
            name: postHeadline(post),
            description: postDescription(post),
            thumbnailUrl: youtubeThumbnail(video.id),
            embedUrl: youtubeEmbedUrl(video.id),
            url: video.url,
            uploadDate: post.createdAt,
          },
        }
      : {}),
    ...(links.length ? { sharedContent: links.slice(0, 3).map((url) => ({ "@type": "WebPage", url })) } : {}),
    ...(topic ? { articleSection: topic.label } : {}),
    ...(extractHashtags(post.text).length ? { keywords: extractHashtags(post.text).join(", ") } : {}),
    interactionStatistic: [counter("LikeAction", post.likeCount), counter("CommentAction", post.commentCount)],
    ...(top.length ? { comment: top.map((c) => ({ ...comment(c), ...(repliesOf(c.id).length ? { comment: repliesOf(c.id).map(comment) } : {}) })) } : {}),
    isPartOf: { "@type": "WebSite", name: "Reblet", url: SITE_URL },
  };
}

// The pictures a link preview should show: the post's photos, or its YouTube video's thumbnail.
const CARD_DESIGN = 8;

// Every post shares with the same black card (see post-card-image), with its photo or video thumbnail inside, so
// links look alike on X whatever the post holds.
export function postPreviewImages(post: PublicPost) {
  // The edit time is in the address so an edited post gets a fresh card instead of the one X and others cached;
  // CARD_DESIGN goes up whenever the card's look changes, for the same reason.
  const v = new Date(post.editedAt ?? post.createdAt).getTime();
  return [{ url: `${postUrl(post.id)}/card?v=${v}-${CARD_DESIGN}`, width: 1200, height: 630 }];
}

// The picture shown inside a post's card: its first photo, else its YouTube video's thumbnail.
export function postCardPhoto(post: PublicPost) {
  if (post.images.length) return post.images[0].url;
  const video = firstYouTubeVideo(post.text);
  return video ? youtubeThumbnail(video.id) : null;
}

// Everything the post page needs, loaded once per request for both its metadata and its content.
// Everything that doesn't depend on another result is fetched at once, so the page waits on two rounds of
// database queries rather than six.
export const getPostPage = cache(async (id: string) => {
  await connection();
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const [doc, hidden, viewer, commentDocs] = await Promise.all([
    findPost(id),
    hiddenAiAuthors(),
    getViewer(),
    PostComment.find({ post: id }).sort({ createdAt: 1 }).limit(300).lean() as unknown as Promise<CommentDoc[]>,
  ]);
  if (!doc) return null;
  if (hidden.some((a) => a.equals(doc.author))) return null;
  const [[post], author, comments] = await Promise.all([
    serializePosts([doc], viewer),
    User.findById(doc.author).select("email").lean() as Promise<{ email?: string } | null>,
    serializeComments(commentDocs, viewer?.id ?? null, Boolean(viewer?.isAdmin), canModerate(viewer?.id ?? null, doc.community)),
  ]);
  if (!post) return null;
  return {
    post,
    comments,
    viewer: viewer ? { name: viewer.name, image: viewer.image } : null,
    indexable: isIndexablePost(doc, author?.email),
  };
});

// A profile page: the profile, its newest posts (server-rendered so they can be crawled), and whether to index it.
// Only real people who have posted something worth reading are indexed; empty profiles stay out of search results.
export const getProfilePage = cache(async (id: string) => {
  await connection();
  if (!isValidObjectId(id)) return null;
  await connectDB();
  // The profile and its posts load side by side, each starting before the viewer is known.
  const viewer = getViewer();
  const docs = Post.find({ author: id }).sort({ createdAt: -1 }).limit(10).lean();
  const [found, posts] = await Promise.all([
    loadProfile(id, viewer),
    Promise.all([docs, viewer]).then(([d, v]) => serializePosts(d as unknown as Parameters<typeof serializePosts>[0], v)),
  ]);
  if (!found) return null;
  return { ...found, posts, indexable: !found.bot && posts.some(hasSubstance) };
});

// Just the profile (name, photo, counts), for pages that don't show its posts, such as the follower lists.
export const getProfileSummary = cache(async (id: string) => {
  await connection();
  if (!isValidObjectId(id)) return null;
  return (await loadProfile(id, null))?.profile ?? null;
});

// schema.org ProfilePage: tells search engines this page is about one person and what they share.
export function profileStructuredData(profile: PublicProfile, posts: PublicPost[]) {
  const { user, counts } = profile;
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: profileUrl(user.id),
    dateCreated: user.joinedAt,
    mainEntity: {
      "@type": "Person",
      "@id": profileUrl(user.id),
      name: user.name,
      identifier: user.id,
      url: profileUrl(user.id),
      ...(user.bio ? { description: user.bio } : {}),
      ...(user.image ? { image: user.image } : {}),
      ...(user.location ? { homeLocation: { "@type": "Place", name: user.location } } : {}),
      ...(user.link ? { sameAs: [user.link] } : {}),
      interactionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/FollowAction", userInteractionCount: counts.followers },
      agentInteractionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/WriteAction", userInteractionCount: counts.posts },
    },
    ...(posts.length
      ? {
          hasPart: posts.slice(0, 10).map((p) => ({
            "@type": "DiscussionForumPosting",
            "@id": postUrl(p.id),
            url: postUrl(p.id),
            headline: postHeadline(p),
            datePublished: p.createdAt,
            author: { "@id": profileUrl(user.id) },
          })),
        }
      : {}),
  };
}

// A topic page: the newest posts filed under it (server-rendered so they can be crawled) and whether to index it.
export const getTopicPage = cache(async (value: string) => {
  await connection();
  await connectDB();
  const hidden = await hiddenAiAuthors();
  const [viewer, docs] = await Promise.all([
    getViewer(),
    Post.find({ topic: value, ...(hidden.length ? { author: { $nin: hidden } } : {}) })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);
  const [posts, indexed] = await Promise.all([
    serializePosts(docs as unknown as Parameters<typeof serializePosts>[0], viewer),
    getIndexableTopics(),
  ]);
  return { posts, signedIn: Boolean(viewer), indexable: indexed.some((t) => t.value === value) };
});

type SitemapPost = { id: string; author: string; topic: string | null; lastModified: string };

// The newest posts worth indexing, for the sitemap. Refreshed every hour.
export async function getIndexablePosts(limit = 5000): Promise<SitemapPost[]> {
  "use cache";
  cacheLife("hours");
  await connectDB();
  const people = (await User.find({ email: { $not: BOT_EMAIL } }).select("_id email").lean()) as unknown as { _id: Types.ObjectId; email: string }[];
  const emailOf = new Map(people.map((p) => [String(p._id), p.email]));
  const posts = (await Post.find({ author: { $in: people.map((p) => p._id) } })
    .sort({ createdAt: -1 })
    .limit(limit * 3)
    .select("text images author topic createdAt editedAt")
    .lean()) as unknown as { _id: Types.ObjectId; text: string; images: unknown[]; author: Types.ObjectId; topic?: string; createdAt: Date; editedAt?: Date }[];
  return posts
    .filter((p) => isIndexablePost(p, emailOf.get(String(p.author))))
    .slice(0, limit)
    .map((p) => ({
      id: String(p._id),
      author: String(p.author),
      topic: p.topic ?? null,
      lastModified: (p.editedAt ?? p.createdAt).toISOString(),
    }));
}

// Topics that have at least one indexable post; empty topic pages stay out of search results.
export async function getIndexableTopics(): Promise<{ value: string; lastModified: string }[]> {
  const posts = await getIndexablePosts();
  return TOPICS.map((t) => ({ value: t.value, latest: posts.find((p) => p.topic === t.value) }))
    .filter((t) => t.latest)
    .map((t) => ({ value: t.value, lastModified: t.latest!.lastModified }));
}
