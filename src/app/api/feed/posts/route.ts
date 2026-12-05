import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { uploadToR2 } from "@/lib/r2";
import { DAILY_POST_LIMIT, getViewer, MAX_IMAGE_BYTES, processPhoto, serializePosts } from "@/lib/social";
import { Post, POST_IMAGES_MAX, POST_TEXT_MAX } from "@/models/Post";
import { classifyTopic, isTopic } from "@/lib/topics";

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
  const text = String(form.get("text") ?? "").replace(/\r\n/g, "\n").trim();
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);

  if (!text && !files.length) return NextResponse.json({ error: "Write something or add a photo" }, { status: 400 });
  if (text.length > POST_TEXT_MAX) return NextResponse.json({ error: `Posts can be up to ${POST_TEXT_MAX} characters` }, { status: 400 });
  if (files.length > POST_IMAGES_MAX) return NextResponse.json({ error: `Add up to ${POST_IMAGES_MAX} photos` }, { status: 400 });
  if (files.some((f) => f.type.startsWith("video/"))) return NextResponse.json({ error: "Videos aren't supported yet" }, { status: 415 });
  if (files.some((f) => f.size > MAX_IMAGE_BYTES)) return NextResponse.json({ error: "Each photo must be 8 MB or smaller" }, { status: 413 });

  await connectDB();
  const today = await Post.countDocuments({ author: viewer.id, createdAt: { $gte: new Date(Date.now() - 86_400_000) } });
  if (today >= DAILY_POST_LIMIT) return NextResponse.json({ error: "You've hit today's posting limit. Try again tomorrow." }, { status: 429 });

  const images = [];
  for (const file of files) {
    const photo = await processPhoto(Buffer.from(await file.arrayBuffer()));
    if (!photo) return NextResponse.json({ error: "Photos must be JPG, PNG, WebP, HEIC or GIF images" }, { status: 415 });
    try {
      const url = await uploadToR2(`feed/${viewer.id}/${randomUUID()}.webp`, photo.data, "image/webp");
      images.push({ url, width: photo.width, height: photo.height });
    } catch (err) {
      console.error("Feed photo upload failed:", err);
      return NextResponse.json({ error: "Photo upload failed, please try again" }, { status: 502 });
    }
  }

  const topic = form.get("topic");
  // A topic picked by the author wins; otherwise one is worked out from what the post says.
  const filed = isTopic(topic) ? topic : classifyTopic(text);
  const post = await Post.create({ author: viewer.id, text, images, ...(filed ? { topic: filed } : {}) });
  const [serialized] = await serializePosts([post.toObject()], viewer);
  return NextResponse.json({ post: serialized });
}
