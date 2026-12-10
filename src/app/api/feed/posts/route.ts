import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { createPost } from "@/lib/create-post";
import { getViewer, serializePosts } from "@/lib/social";

// Creates a post from multipart form data: "text" and up to four "photos". Videos are not accepted.
export async function POST(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to post" }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid post" }, { status: 400 });
  }
  const created = await createPost(viewer.id, form);
  if (!created.ok) return NextResponse.json({ error: created.error }, { status: created.status });
  const { post } = created;
  const [serialized] = await serializePosts([post.toObject()], viewer);
  return NextResponse.json({ post: serialized });
}
