import PostView from "./PostView";

// Each post is rendered per request from its id; nothing here can be prerendered.
export const instant = false;

export default async function PostPage({ params }: PageProps<"/feed/post/[id]">) {
  const { id } = await params;
  return <PostView id={id} />;
}
