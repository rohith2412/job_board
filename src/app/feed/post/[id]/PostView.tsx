"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import type { PublicPost } from "@/lib/social";
import Comments from "@/components/feed/Comments";
import FeedHeader from "@/components/feed/FeedHeader";
import PostCard from "@/components/feed/PostCard";
import PostInsights from "@/components/feed/PostInsights";
import { trackPostView } from "@/components/feed/track";

export default function PostView({ id }: { id: string }) {
  const { data: session } = useSession();
  const [post, setPost] = useState<PublicPost | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing" | "deleted">("loading");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/feed/posts/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (cancelled) return;
        setPost(d.post);
        setState("ok");
        if (!d.post.mine) trackPostView(d.post.id);
      })
      .catch(() => !cancelled && setState("missing"));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const viewer = session?.user ? { name: session.user.name ?? "You", image: session.user.image ?? "" } : null;

  return (
    <main className="min-h-screen w-full">
      <FeedHeader title="Post" back />
      {state === "loading" && (
        <div className="flex justify-center py-16">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-gray-800 dark:border-zinc-700 dark:border-t-zinc-200" />
        </div>
      )}
      {(state === "missing" || state === "deleted") && (
        <p className="px-6 py-16 text-center text-sm text-gray-500 dark:text-zinc-400">
          {state === "deleted" ? "Post deleted." : "This post doesn't exist or was deleted."}
        </p>
      )}
      {state === "ok" && post && (
        <>
          <PostCard post={post} signedIn={Boolean(viewer)} linkToPost={false} onDeleted={() => setState("deleted")} />
          {post.mine && <PostInsights postId={post.id} />}
          <Comments postId={post.id} viewer={viewer} />
        </>
      )}
    </main>
  );
}
