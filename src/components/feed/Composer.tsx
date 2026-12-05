"use client";
/* eslint-disable @next/next/no-img-element -- local previews are object URLs */

import { useEffect, useRef, useState } from "react";
import type { PublicPost } from "@/lib/social";
import Avatar from "./Avatar";
import { TOPICS } from "@/lib/topics";

const MAX_PHOTOS = 4;
const MAX_CHARS = 2000;
const MAX_SIDE = 2048;
// Vercel caps request bodies at about 4.5 MB, so photos are shrunk in the browser before upload.
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

type Draft = { file: File; preview: string };

async function shrink(file: File): Promise<File> {
  if (file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    return blob && blob.size < file.size ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    // The browser couldn't decode it (e.g. HEIC outside Safari); the server will try.
    return file;
  }
}

export default function Composer({
  name,
  image,
  onPosted,
  defaultTopic,
}: {
  name: string;
  image: string;
  onPosted: (post: PublicPost) => void;
  defaultTopic?: string;
}) {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<Draft[]>([]);
  const [busy, setBusy] = useState(false);
  const [topic, setTopic] = useState<string | null>(defaultTopic ?? null);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const photosRef = useRef(photos);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  function addFiles(list: FileList | File[]) {
    setError("");
    const files = [...list];
    if (files.some((f) => f.type.startsWith("video/"))) setError("Videos aren't supported yet. Photos only for now.");
    const imagesOnly = files.filter((f) => f.type.startsWith("image/"));
    const room = MAX_PHOTOS - photos.length;
    if (imagesOnly.length > room) setError(`You can add up to ${MAX_PHOTOS} photos.`);
    setPhotos((prev) => [...prev, ...imagesOnly.slice(0, room).map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
  }

  function removePhoto(i: number) {
    setPhotos((prev) => {
      URL.revokeObjectURL(prev[i].preview);
      return prev.filter((_, j) => j !== i);
    });
  }

  async function submit() {
    if (busy || (!text.trim() && !photos.length)) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("text", text);
      if (topic) form.set("topic", topic);
      let total = 0;
      for (const p of photos) {
        const small = await shrink(p.file);
        total += small.size;
        form.append("photos", small);
      }
      if (total > MAX_UPLOAD_BYTES) throw new Error("Those photos are too large together. Try fewer or smaller photos.");
      const res = await fetch("/api/feed/posts", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't post. Try again.");
      photos.forEach((p) => URL.revokeObjectURL(p.preview));
      setPhotos([]);
      setText("");
      if (area.current) area.current.style.height = "";
      onPosted(data.post);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't post. Try again.");
    }
    setBusy(false);
  }

  const over = text.length > MAX_CHARS;
  const canPost = !busy && !over && (text.trim().length > 0 || photos.length > 0);

  return (
    <div className="border-b border-gray-100 px-4 py-4 dark:border-zinc-800">
      <div className="flex gap-3">
        <Avatar name={name} image={image} />
        <div className="min-w-0 flex-1">
          <textarea
            id="composer"
            ref={area}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 400)}px`;
            }}
            onPaste={(e) => {
              const files = [...e.clipboardData.files].filter((f) => f.type.startsWith("image/"));
              if (files.length) {
                e.preventDefault();
                addFiles(files);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
            }}
            rows={2}
            placeholder="Share an update, a win, or a question about your job search…"
            aria-label="Write a post"
            className="w-full resize-none bg-transparent py-2 text-[15px] leading-relaxed text-gray-900 placeholder-gray-400 focus:outline-none dark:text-zinc-100 dark:placeholder-zinc-500"
          />
          {photos.length > 0 && (
            <div className={`mt-2 grid gap-2 ${photos.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
              {photos.map((p, i) => (
                <div key={p.preview} className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-zinc-800">
                  <img src={p.preview} alt="" className={`w-full object-cover ${photos.length === 1 ? "max-h-80" : "aspect-square"}`} />
                  <button
                    onClick={() => removePhoto(i)}
                    aria-label="Remove photo"
                    className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-1.5 text-white hover:bg-black cursor-pointer"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1" role="radiogroup" aria-label="Topic">
            {TOPICS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={topic === t.value}
                onClick={() => setTopic(topic === t.value ? null : t.value)}
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors cursor-pointer ${
                  topic === t.value ? t.className + " ring-2 ring-current" : "border border-gray-200 text-gray-500 hover:text-gray-800 dark:border-zinc-700 dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {error && <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-gray-100 pt-2.5 dark:border-zinc-800">
            <div className="flex items-center gap-1">
              <input
                ref={input}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif"
                multiple
                hidden
                onChange={(e) => {
                  if (e.target.files) addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <button
                onClick={() => input.current?.click()}
                disabled={photos.length >= MAX_PHOTOS || busy}
                aria-label="Add photos"
                title={`Add up to ${MAX_PHOTOS} photos`}
                className="rounded-full p-2 text-green-700 transition-colors hover:bg-green-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 dark:text-green-400 dark:hover:bg-green-950/40"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" />
                </svg>
              </button>
              {photos.length > 0 && <span className="text-xs text-gray-400 dark:text-zinc-500">{photos.length}/{MAX_PHOTOS}</span>}
            </div>
            <div className="flex items-center gap-3">
              {text.length > MAX_CHARS - 200 && (
                <span className={`text-xs tabular-nums ${over ? "font-semibold text-red-600" : "text-gray-400"}`}>{MAX_CHARS - text.length}</span>
              )}
              <button
                onClick={submit}
                disabled={!canPost}
                className="rounded-full border-2 border-black bg-green-300 px-5 py-1.5 text-sm font-semibold text-black shadow-[0_3px_0_0_#000] transition-all hover:translate-y-[1px] hover:shadow-[0_2px_0_0_#000] active:translate-y-[3px] active:shadow-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:translate-y-0"
              >
                {busy ? "Posting…" : "Post"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
