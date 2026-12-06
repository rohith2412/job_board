import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { randomUUID } from "node:crypto";
import { connectDB } from "@/lib/mongodb";
import { getViewer, MAX_IMAGE_BYTES, processPhoto } from "@/lib/social";
import { signedUploadUrl, uploadToR2 } from "@/lib/r2";
import { NoteUpload } from "@/models/NoteUpload";

const noStore = { headers: { "Cache-Control": "no-store" } };

const VIDEO_MAX_BYTES = 200 * 1024 * 1024;
const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
const DAILY = { image: 150, video: 20 };
const DAILY_VIDEO_BYTES = 2 * 1024 * 1024 * 1024;

async function overLimit(owner: string, kind: "image" | "video", size: number) {
  const since = new Date(Date.now() - 86_400_000);
  const rows = (await NoteUpload.find({ owner, kind, createdAt: { $gte: since } }).select("size").lean()) as unknown as { size: number }[];
  if (rows.length >= DAILY[kind]) return `You can add up to ${DAILY[kind]} ${kind === "image" ? "photos" : "videos"} a day. Try again tomorrow.`;
  if (kind === "video" && rows.reduce((t, r) => t + r.size, 0) + size > DAILY_VIDEO_BYTES) return "You've reached today's video upload limit (2 GB). Try again tomorrow.";
  return null;
}

// Photos and videos for notes pages.
//   A photo is sent as form data (`file`), re-encoded to WebP (fixing rotation, dropping metadata such as GPS
//   location) and stored; the reply has its URL and size.
//   A video is too big to pass through here, so the request is JSON ({ kind: "video", type, size }) and the
//   reply has a URL to upload it to directly, and the URL it will play from.
export async function POST(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to add photos and videos" }, { status: 401 });
  await connectDB();

  if ((req.headers.get("content-type") ?? "").includes("application/json")) {
    const body = (await req.json().catch(() => ({}))) as { kind?: unknown; type?: unknown; size?: unknown };
    const ext = typeof body.type === "string" ? VIDEO_TYPES[body.type] : undefined;
    if (body.kind !== "video" || !ext) return NextResponse.json({ error: "Videos must be MP4, WebM or MOV files" }, { status: 415 });
    const size = typeof body.size === "number" ? body.size : 0;
    if (!(size > 0)) return NextResponse.json({ error: "That video is empty" }, { status: 400 });
    if (size > VIDEO_MAX_BYTES) return NextResponse.json({ error: "Videos must be 200 MB or smaller" }, { status: 413 });
    const limited = await overLimit(viewer.id, "video", size);
    if (limited) return NextResponse.json({ error: limited }, { status: 429 });
    const key = `notes/${viewer.id}/${randomUUID()}.${ext}`;
    const signed = await signedUploadUrl(key, body.type as string, size);
    await NoteUpload.create({ owner: viewer.id, kind: "video", size, key });
    return NextResponse.json(signed, noStore);
  }

  let file: File | null = null;
  try {
    const value = (await req.formData()).get("file");
    file = value instanceof File ? value : null;
  } catch {}
  if (!file) return NextResponse.json({ error: "No photo was sent" }, { status: 400 });
  if (file.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: "Photos must be 8 MB or smaller" }, { status: 413 });
  const limited = await overLimit(viewer.id, "image", file.size);
  if (limited) return NextResponse.json({ error: limited }, { status: 429 });
  const photo = await processPhoto(Buffer.from(await file.arrayBuffer()));
  if (!photo) return NextResponse.json({ error: "Photos must be JPG, PNG, WebP, HEIC or GIF images" }, { status: 415 });
  const key = `notes/${viewer.id}/${randomUUID()}.webp`;
  const url = await uploadToR2(key, photo.data, "image/webp");
  await NoteUpload.create({ owner: viewer.id, kind: "image", size: photo.data.length, key });
  return NextResponse.json({ url, width: photo.width, height: photo.height }, noStore);
}
