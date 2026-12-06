"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import type { PublicPost } from "@/lib/social";
import type { PublicComment } from "@/lib/comments";
import Comments from "@/components/feed/Comments";
import FeedHeader from "@/components/feed/FeedHeader";
import PostCard from "@/components/feed/PostCard";
import PostInsights from "@/components/feed/PostInsights";
import { trackPostView } from "@/components/feed/track";

// The post and its comments arrive server-rendered, so search engines and link previews see the whole thread.
type Viewer = { name: string; image: string } | null;

export default function PostView({
  post,
  comments,
  viewer: serverViewer,
  headline,
}: {
  post: PublicPost;
  comments: PublicComment[];
  viewer: Viewer;
  headline: string;
}) {
  const { data: session, status } = useSession();
  const [deleted, setDeleted] = useState(false);

  useEffect(() => {
    if (!post.mine) trackPostView(post.id);
  }, [post.id, post.mine]);

  // The server already knows who is signed in; the client session takes over once it loads.
  const viewer =
    status === "loading" ? serverViewer : session?.user ? { name: session.user.name ?? "You", image: session.user.image ?? "" } : null;

  return (
    <main className="min-h-screen w-full">
      <FeedHeader title="Post" titleAs="p" back />
      <h1 className="sr-only">{headline}</h1>
      {deleted ? (
        <p className="px-6 py-16 text-center text-sm text-gray-500 dark:text-zinc-400">Post deleted.</p>
      ) : (
        <>
          <PostCard post={post} signedIn={Boolean(viewer)} linkToPost={false} onDeleted={() => setDeleted(true)} />
          {post.mine && <PostInsights postId={post.id} />}
          <Comments postId={post.id} viewer={viewer} initial={comments} />
        </>
      )}
    </main>
  );
}
