import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import sharp from "sharp";
import { uploadToR2 } from "@/lib/r2";

// Profile photos show at 40–120px, so they're stored at most 400px square as WebP (a phone photo is several MB
// otherwise, loaded on every post and comment). Re-encoding also fixes rotation and drops metadata such as GPS.
async function shrinkAvatar(input: Buffer): Promise<Buffer | null> {
  try {
    return await sharp(input, { limitInputPixels: 50_000_000, failOn: "error" })
      .rotate()
      .resize({ width: 400, height: 400, fit: "cover", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return null;
  }
}

const MAX_SIZE = 5 * 1024 * 1024; // 5MB

const ALLOWED_TYPES: Record<string, string[]> = {
  logo: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
  avatars: ["image/png", "image/jpeg", "image/webp"],
  resume: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
};

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const folder = (formData.get("folder") as string) || "misc";

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "File too large (max 5MB)" }, { status: 400 });
  }

  const allowed = ALLOWED_TYPES[folder] || [
    ...ALLOWED_TYPES.logo,
    ...ALLOWED_TYPES.resume,
  ];
  if (!allowed.includes(file.type)) {
    return NextResponse.json(
      { error: `File type ${file.type} not allowed` },
      { status: 400 }
    );
  }

  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (folder === "avatars") {
    const small = await shrinkAvatar(buffer);
    if (!small) return NextResponse.json({ error: "That image couldn't be read" }, { status: 400 });
    const key = `${folder}/${id}.webp`;
    return NextResponse.json({ url: await uploadToR2(key, small, "image/webp"), key });
  }

  const ext = file.name.split(".").pop() || "bin";
  const key = `${folder}/${id}.${ext}`;
  const url = await uploadToR2(key, buffer, file.type);

  return NextResponse.json({ url, key });
}
