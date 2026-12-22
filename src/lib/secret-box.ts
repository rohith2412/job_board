import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

// Encrypts what the admin saves on the admin page, with a key made from the site's sign-in secret, so a copy of the
// database alone doesn't give it away. `name` is part of the seal: a value moved to another name can't be read.

// The label never changes: everything saved so far was sealed with it.
function lock(): Buffer {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return Buffer.from(hkdfSync("sha256", secret, "", "reblet-payment-settings", 32));
}

export function encrypt(name: string, text: string): string {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", lock(), iv).setAAD(Buffer.from(name));
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}

// Empty when there is nothing saved, or it can't be read any more (the sign-in secret changed): it has to be entered again.
export function decrypt(name: string, saved?: string): string {
  if (!saved) return "";
  try {
    const raw = Buffer.from(saved, "base64");
    const d = createDecipheriv("aes-256-gcm", lock(), raw.subarray(0, 12), { authTagLength: 16 }).setAAD(Buffer.from(name)).setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return "";
  }
}
