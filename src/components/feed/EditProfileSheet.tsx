"use client";

import { useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import Avatar from "./Avatar";

export type EditableProfile = { name: string; image: string; bio: string; location: string; link: string };

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-[15px] text-gray-900 placeholder-gray-400 transition-colors focus:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-200 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder-zinc-500 dark:focus:border-zinc-500 dark:focus:ring-white/10";

function Field({ label, count, max, children }: { label: string; count?: number; max?: number; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-xs font-semibold text-gray-500 dark:text-zinc-400">
        {label}
        {max !== undefined && <span className={`tabular-nums font-normal ${count! > max ? "text-red-500" : ""}`}>{count}/{max}</span>}
      </span>
      {children}
    </label>
  );
}

// The sheet for editing your own profile: photo, name, bio, location and website.
export default function EditProfileSheet({
  initial,
  onClose,
  onSaved,
}: {
  initial: EditableProfile;
  onClose: () => void;
  onSaved: (p: EditableProfile) => void;
}) {
  const { update } = useSession();
  const [form, setForm] = useState(initial);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const set = (k: keyof EditableProfile) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", f);
      body.append("folder", "avatars");
      const res = await fetch("/api/upload", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setForm((p) => ({ ...p, image: data.url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    }
    setUploading(false);
  }

  async function save() {
    if (!form.name.trim()) return setError("Add your name.");
    if (form.bio.length > 160) return setError("Keep your bio under 160 characters.");
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't save. Try again.");
      await update();
      onSaved({ ...form, name: data.name ?? form.name.trim(), link: data.link ?? form.link, location: data.location ?? form.location, bio: data.bio ?? form.bio });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Try again.");
    }
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Edit profile"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-lg sm:rounded-3xl dark:bg-zinc-900"
      >
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-zinc-800">
          <button onClick={onClose} className="rounded-full px-3 py-1.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer dark:text-zinc-300 dark:hover:bg-white/10">
            Cancel
          </button>
          <h2 className="font-bold">Edit profile</h2>
          <button
            onClick={save}
            disabled={saving || uploading}
            className="rounded-full bg-gray-900 px-4 py-1.5 text-sm font-bold text-white hover:bg-black cursor-pointer disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 pb-[max(20px,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar name={form.name} image={form.image} size={80} />
              {uploading && (
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
                  <span className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" />
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={upload} />
              <button
                type="button"
                onClick={() => file.current?.click()}
                disabled={uploading}
                className="rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold hover:bg-gray-50 cursor-pointer disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-white/5"
              >
                {form.image ? "Change photo" : "Upload photo"}
              </button>
              {form.image && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, image: "" }))}
                  className="rounded-full px-4 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50 cursor-pointer dark:text-red-400 dark:hover:bg-red-500/10"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <Field label="Name">
            <input value={form.name} onChange={set("name")} maxLength={100} autoComplete="name" className={inputClass} />
          </Field>
          <Field label="Bio" count={form.bio.length} max={160}>
            <textarea value={form.bio} onChange={set("bio")} rows={3} placeholder="CS @ State '27 · looking for SWE internships" className={`${inputClass} resize-none`} />
          </Field>
          <Field label="Location">
            <input value={form.location} onChange={set("location")} maxLength={60} placeholder="Toronto, ON" className={inputClass} />
          </Field>
          <Field label="Website">
            <input value={form.link} onChange={set("link")} maxLength={200} inputMode="url" autoCapitalize="off" spellCheck={false} placeholder="yourname.dev" className={inputClass} />
          </Field>
          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>
      </div>
    </div>
  );
}
