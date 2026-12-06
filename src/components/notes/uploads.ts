"use client";

// Uploads for notes pages: photos go through the server (which re-encodes them); videos go straight to storage.

const SERVER_LIMIT = 4 * 1024 * 1024; // requests over ~4.5 MB never reach the server

// Big photos are scaled down in the browser first so the upload fits; the server re-encodes them anyway.
async function shrink(file: File): Promise<Blob> {
  if (file.size <= SERVER_LIMIT || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.88));
  } catch {
    return file;
  }
}

async function errorOf(r: Response, fallback: string) {
  const d = await r.json().catch(() => null);
  return new Error(d?.error || fallback);
}

export async function uploadPhoto(file: File): Promise<{ url: string; width: number; height: number }> {
  if (!file.type.startsWith("image/")) throw new Error("That file isn't a photo");
  const body = new FormData();
  body.append("file", await shrink(file), file.name);
  const r = await fetch("/api/notes/upload", { method: "POST", body });
  if (!r.ok) throw await errorOf(r, r.status === 413 ? "That photo is too big" : "Couldn't upload the photo");
  return r.json();
}

// Reports progress from 0 to 1 while the video uploads.
export async function uploadVideo(file: File, onProgress: (p: number) => void): Promise<{ url: string; width: number | null; height: number | null }> {
  const r = await fetch("/api/notes/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "video", type: file.type, size: file.size }),
  });
  if (!r.ok) throw await errorOf(r, "Couldn't upload the video");
  const { uploadUrl, url } = (await r.json()) as { uploadUrl: string; url: string };

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Couldn't upload the video")));
    xhr.onerror = () => reject(new Error("Couldn't upload the video. Check your connection and try again."));
    xhr.send(file);
  });

  // The video's shape, so the page doesn't jump when it loads.
  const size = await new Promise<{ width: number | null; height: number | null }>((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => resolve({ width: v.videoWidth || null, height: v.videoHeight || null });
    v.onerror = () => resolve({ width: null, height: null });
    v.src = URL.createObjectURL(file);
  });
  return { url, ...size };
}

export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
}
