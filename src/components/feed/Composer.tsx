"use client";
/* eslint-disable @next/next/no-img-element -- local previews are object URLs */

import { useEffect, useRef, useState } from "react";
import type { PublicPost } from "@/lib/social";
import Avatar from "./Avatar";
import YouTubeEmbed from "./YouTubeEmbed";
import { firstYouTubeVideo, parseYouTube, withoutVideoLink } from "@/lib/youtube";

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
  communityId,
}: {
  name: string;
  image: string;
  onPosted: (post: PublicPost) => void;
  defaultTopic?: string;
  // Posting inside a community: the post goes there, and only text and photos are allowed (no video).
  communityId?: string;
}) {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<Draft[]>([]);
  const [busy, setBusy] = useState(false);
  // Posts written while viewing a topic are filed under it.
  const topic = defaultTopic ?? null;
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const photosRef = useRef(photos);
  // Hashtag being typed at the caret ("#fi|") and the existing tags that match it.
  const [tagQuery, setTagQuery] = useState<{ text: string; start: number; end: number } | null>(null);
  const [tagHits, setTagHits] = useState<{ tag: string; posts: number }[]>([]);
  const [tagActive, setTagActive] = useState(0);
  // The card lifts while you're writing in it, and lights up when photos are dragged over it.
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [videoLink, setVideoLink] = useState("");
  const [videoError, setVideoError] = useState("");
  // A video added with the YouTube button is kept out of the text box and added to the post when it's sent.
  const [video, setVideo] = useState("");

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  // Looks for a hashtag right before the caret and remembers where it sits so a suggestion can replace it.
  function findTag(el: HTMLTextAreaElement) {
    const caret = el.selectionStart ?? 0;
    if (caret !== el.selectionEnd) return setTagQuery(null);
    const m = el.value.slice(0, caret).match(/(^|[^\w&/#])#([A-Za-z][A-Za-z0-9_]{0,49})$/);
    setTagQuery(m ? { text: m[2], start: caret - m[2].length - 1, end: caret } : null);
  }

  useEffect(() => {
    if (!tagQuery) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/feed/hashtags?q=${encodeURIComponent(tagQuery.text)}`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : { tags: [] }))
        .then((d: { tags: { tag: string; posts: number }[] }) => {
          setTagHits(d.tags);
          setTagActive(0);
        })
        .catch(() => {});
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [tagQuery]);

  const suggestions = tagQuery ? tagHits : [];

  function pickTag(tag: string) {
    if (!tagQuery) return;
    const next = `${text.slice(0, tagQuery.start)}#${tag} ${text.slice(tagQuery.end)}`;
    const caret = tagQuery.start + tag.length + 2;
    setText(next);
    setTagQuery(null);
    setTagHits([]);
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(caret, caret);
    });
  }

  const parsedVideo = video ? parseYouTube(video) : null;
  const draftVideo = parsedVideo ? { ...parsedVideo, raw: video } : firstYouTubeVideo(text);
  const fullText = video ? (text.trim() ? `${text.replace(/\s+$/, "")}\n\n${video}` : video) : text;

  function addVideo() {
    const link = videoLink.trim();
    if (!parseYouTube(link)) return setVideoError("That doesn't look like a YouTube video link.");
    if (draftVideo) return setVideoError("A post can have one video. Remove the current one first.");
    setVideo(link);
    setVideoLink("");
    setVideoError("");
    setVideoOpen(false);
    requestAnimationFrame(() => area.current?.focus());
  }

  function removeVideo() {
    if (video) setVideo("");
    else if (draftVideo) setText((t) => withoutVideoLink(t, draftVideo.raw));
  }

  // Puts a "#" at the caret so the hashtag suggestions open as soon as you type a letter.
  function insertHash() {
    const el = area.current;
    if (!el) return;
    const at = el.selectionStart ?? text.length;
    const before = text.slice(0, at);
    const lead = before && !/\s$/.test(before) ? " " : "";
    const next = `${before}${lead}#${text.slice(el.selectionEnd ?? at)}`;
    const caret = at + lead.length + 1;
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  }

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
    if (busy || (!fullText.trim() && !photos.length)) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("text", fullText);
      if (topic) form.set("topic", topic);
      if (communityId) form.set("community", communityId);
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
      setVideo("");
      if (area.current) area.current.style.height = "";
      onPosted(data.post);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't post. Try again.");
    }
    setBusy(false);
  }

  const over = fullText.length > MAX_CHARS;
  const canPost = !busy && !over && (fullText.trim().length > 0 || photos.length > 0);
  const open = focused || fullText.length > 0 || photos.length > 0 || videoOpen;
  const left = MAX_CHARS - fullText.length;
  const used = Math.min(fullText.length / MAX_CHARS, 1);
  const ringColor = over ? "#ef4444" : left <= 200 ? "#f59e0b" : "#1d9bf0";
  const shortcut = focused && typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";

  return (
    <div className="px-3 pt-3 sm:px-4 sm:pt-4">
      <div
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
        }}
        onDragOver={(e) => {
          if (![...e.dataTransfer.types].includes("Files")) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(e) => {
          if (!e.dataTransfer.files.length) return;
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={`relative rounded-2xl border p-3 transition-all duration-200 sm:p-4 ${
          dragging
            ? "border-[#1d9bf0] bg-[#1d9bf0]/5"
            : open
              ? "border-gray-300 bg-white shadow-[0_12px_32px_-12px_rgba(15,23,42,0.18)] dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-[0_12px_32px_-12px_rgba(0,0,0,0.8)]"
              : "border-gray-200 bg-gray-50/70 hover:border-gray-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
        }`}
      >
        <div className="flex gap-3">
          <div className="h-fit shrink-0 self-start rounded-full ring-2 ring-white shadow-sm dark:ring-zinc-900">
            <Avatar name={name} image={image} />
          </div>
          <div className="min-w-0 flex-1">
            {open && (
              <div className="mb-1 flex items-center gap-2">
                <span className="truncate text-sm font-bold text-gray-900 dark:text-zinc-100">{name}</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-2 py-0.5 text-[11px] font-semibold text-gray-600 dark:border-zinc-700 dark:text-zinc-300">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
                  </svg>
                  Public
                </span>
              </div>
            )}
            <textarea
              id="composer"
              ref={area}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                findTag(e.target);
                e.target.style.height = "auto";
                e.target.style.height = `${Math.min(e.target.scrollHeight, 400)}px`;
              }}
              onSelect={(e) => findTag(e.currentTarget)}
              onBlur={() => setTimeout(() => setTagQuery(null), 150)}
              role="combobox"
              aria-expanded={suggestions.length > 0}
              aria-controls="hashtag-suggestions"
              aria-autocomplete="list"
              onPaste={(e) => {
                const files = [...e.clipboardData.files].filter((f) => f.type.startsWith("image/"));
                if (files.length) {
                  e.preventDefault();
                  addFiles(files);
                }
              }}
              onKeyDown={(e) => {
                if (suggestions.length > 0) {
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    const step = e.key === "ArrowDown" ? 1 : -1;
                    setTagActive((i) => (i + step + suggestions.length) % suggestions.length);
                    return;
                  }
                  if ((e.key === "Enter" && !e.metaKey && !e.ctrlKey) || e.key === "Tab") {
                    e.preventDefault();
                    pickTag(suggestions[tagActive]?.tag ?? suggestions[0].tag);
                    return;
                  }
                  if (e.key === "Escape") {
                    setTagQuery(null);
                    return;
                  }
                }
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
              }}
              rows={open ? 3 : 2}
              placeholder={communityId ? "Share something with the community" : "Share study material, a resource or a question"}
              aria-label="Write a post"
              className="block w-full resize-none bg-transparent py-1.5 text-[17px] leading-relaxed text-gray-900 placeholder-gray-500 focus:outline-none dark:text-zinc-100 dark:placeholder-zinc-500"
            />
            {suggestions.length > 0 && (
              <ul
                id="hashtag-suggestions"
                role="listbox"
                aria-label="Hashtag suggestions"
                className="mb-1 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-[#0f1113]"
              >
                {suggestions.map((t, i) => (
                  <li key={t.tag} role="option" aria-selected={i === tagActive}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pickTag(t.tag)}
                      onMouseEnter={() => setTagActive(i)}
                      className={`flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left cursor-pointer ${i === tagActive ? "bg-gray-100 dark:bg-white/10" : ""}`}
                    >
                      <span className="font-semibold text-[#1d9bf0]">#{t.tag}</span>
                      <span className="text-xs text-gray-500 dark:text-zinc-400">
                        {t.posts} {t.posts === 1 ? "post" : "posts"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {photos.length > 0 && (
              <div className={`mt-2 grid gap-2 ${photos.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                {photos.map((p, i) => (
                  <div
                    key={p.preview}
                    className={`relative overflow-hidden rounded-xl border border-gray-200 dark:border-zinc-800 ${photos.length === 1 ? "w-fit max-w-[50%] justify-self-start" : ""}`}
                  >
                    {/* One photo shows whole, at its own shape, at most half the box wide; several show as square tiles. */}
                    <img
                      src={p.preview}
                      alt=""
                      className={photos.length === 1 ? "block h-auto max-h-[16rem] w-auto max-w-full" : "aspect-square w-full object-cover"}
                    />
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
            {draftVideo && <YouTubeEmbed key={draftVideo.id} video={draftVideo} onRemove={removeVideo} />}
            {videoOpen && !communityId && (
              <div className="mt-2">
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    inputMode="url"
                    autoFocus
                    value={videoLink}
                    onChange={(e) => {
                      setVideoLink(e.target.value);
                      setVideoError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addVideo();
                      } else if (e.key === "Escape") setVideoOpen(false);
                    }}
                    placeholder="Paste a YouTube link"
                    aria-label="YouTube link"
                    className="min-w-0 flex-1 rounded-full border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-200 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500 dark:focus:ring-white/10"
                  />
                  <button
                    type="button"
                    onClick={addVideo}
                    disabled={!videoLink.trim()}
                    className="rounded-full bg-gray-900 px-4 py-2 text-sm font-bold text-white hover:bg-black cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                  >
                    Add
                  </button>
                </div>
                {videoError && <p role="alert" className="mt-1.5 text-sm text-red-600 dark:text-red-400">{videoError}</p>}
              </div>
            )}
            {error && <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
            {dragging && (
              <p className="mt-2 text-sm font-semibold text-[#1d9bf0]">Drop photos to add them</p>
            )}
            <div className={`mt-2 flex items-center justify-between gap-3 ${open ? "border-t border-gray-100 pt-3 dark:border-zinc-800" : ""}`}>
              <div className="-ml-2 flex items-center">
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
                  type="button"
                  onClick={() => input.current?.click()}
                  disabled={photos.length >= MAX_PHOTOS || busy}
                  aria-label="Add photos"
                  title={`Add up to ${MAX_PHOTOS} photos`}
                  className="rounded-full p-2 text-[#1d9bf0] transition-colors hover:bg-[#1d9bf0]/10 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={insertHash}
                  disabled={busy}
                  aria-label="Add a hashtag"
                  title="Add a hashtag"
                  className="rounded-full p-2 text-[#1d9bf0] transition-colors hover:bg-[#1d9bf0]/10 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 9h16M4 15h16M10 3L8 21M16 3l-2 18" />
                  </svg>
                </button>
                {!communityId && (
                <button
                  type="button"
                  onClick={() => {
                    setVideoOpen((o) => !o);
                    setVideoError("");
                  }}
                  disabled={busy}
                  aria-label="Add a YouTube video"
                  aria-expanded={videoOpen}
                  title="Add a YouTube video"
                  className="rounded-full p-2 text-[#1d9bf0] transition-colors hover:bg-[#1d9bf0]/10 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2.5" y="5" width="19" height="14" rx="4" /><path d="M10 9.5v5l4.5-2.5z" fill="currentColor" />
                  </svg>
                </button>
                )}
                {photos.length > 0 && <span className="ml-1 text-xs font-medium text-gray-500 dark:text-zinc-400">{photos.length}/{MAX_PHOTOS} photos</span>}
              </div>
              <div className="flex items-center gap-3">
                {focused && !text && !photos.length && (
                  <span className="hidden text-xs text-gray-400 sm:inline dark:text-zinc-500">
                    <kbd className="rounded border border-gray-200 px-1 font-sans dark:border-zinc-700">{shortcut}</kbd>{" "}
                    <kbd className="rounded border border-gray-200 px-1 font-sans dark:border-zinc-700">Enter</kbd> to post
                  </span>
                )}
                {text.length > 0 && (
                  <span className="flex items-center gap-2" title={`${left} characters left`}>
                    {left <= 200 && <span className={`text-xs tabular-nums ${over ? "font-semibold text-red-600" : "text-amber-600"}`}>{left}</span>}
                    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="-rotate-90">
                      <circle cx="11" cy="11" r="9" fill="none" strokeWidth="2.5" className="stroke-gray-200 dark:stroke-zinc-700" />
                      <circle cx="11" cy="11" r="9" fill="none" strokeWidth="2.5" stroke={ringColor} strokeLinecap="round" strokeDasharray={2 * Math.PI * 9} strokeDashoffset={2 * Math.PI * 9 * (1 - used)} className="transition-[stroke-dashoffset] duration-200" />
                    </svg>
                    <span className="h-6 w-px bg-gray-200 dark:bg-zinc-700" />
                  </span>
                )}
                <button
                  type="button"
                  onClick={submit}
                  disabled={!canPost}
                  className={`rounded-full px-5 py-2 text-sm font-bold transition-all cursor-pointer disabled:cursor-not-allowed ${
                    canPost
                      ? "bg-gray-900 text-white shadow-[0_4px_14px_-4px_rgba(15,23,42,0.5)] hover:bg-black active:scale-[0.97] dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                      : "bg-gray-200 text-gray-400 dark:bg-zinc-800 dark:text-zinc-500"
                  }`}
                >
                  {busy ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Posting
                    </span>
                  ) : (
                    "Post"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
