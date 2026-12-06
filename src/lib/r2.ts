import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { usingDemoDatabase } from "@/lib/demo-db";

const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY!,
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_KEY!,
  },
});

export async function uploadToR2(
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET!,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
  return `${process.env.CLOUDFLARE_R2_PUBLIC_URL}/${key}`;
}

export function r2KeyFromUrl(url: string): string | null {
  const prefix = `${process.env.CLOUDFLARE_R2_PUBLIC_URL}/`;
  return url.startsWith(prefix) ? url.slice(prefix.length) : null;
}

// The demo database is a copy of production that shares this bucket, so a delete made from it would remove
// files live records still use. Deletes are skipped there.

export async function deleteFromR2(key: string) {
  if (usingDemoDatabase()) return;
  await s3.send(
    new DeleteObjectCommand({ Bucket: process.env.CLOUDFLARE_R2_BUCKET!, Key: key })
  );
}

// A short-lived URL the browser can PUT one file of exactly this type and size to, for uploads too big to
// pass through the server (videos). The bucket's CORS rules must allow PUT from the site.
export async function signedUploadUrl(key: string, contentType: string, size: number) {
  const command = new PutObjectCommand({ Bucket: process.env.CLOUDFLARE_R2_BUCKET!, Key: key, ContentType: contentType, ContentLength: size });
  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 600, signableHeaders: new Set(["content-type", "content-length"]) });
  return { uploadUrl, url: `${process.env.CLOUDFLARE_R2_PUBLIC_URL}/${key}` };
}
