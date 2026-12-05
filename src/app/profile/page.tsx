"use client";

import { useSession, signIn } from "next-auth/react";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { AVATARS, avatarNumber, avatarToken, resolveImage } from "@/lib/avatars";

// Edits the signed-in user's name, photo or avatar, and bio. Everything else lives in the navbar's profile menu.
function ProfileContent() {
  const { data: session, status, update: updateSession } = useSession();
  const router = useRouter();
  // null means "unchanged": the form shows the saved value until the user edits it.
  const [editName, setEditName] = useState<string | null>(null);
  const [editImage, setEditImage] = useState<string | null>(null);
  const [editBio, setEditBio] = useState<string | null>(null);
  const [savedBio, setSavedBio] = useState("");
  const [bioLoading, setBioLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/user/profile", { cache: "no-store" })
      .then((r): Promise<{ bio?: string }> => (r.ok ? r.json() : Promise.resolve({})))
      .then((data) => setSavedBio(data.bio ?? ""))
      .catch(() => {})
      .finally(() => setBioLoading(false));
  }, [status]);

  const nameValue = editName ?? session?.user?.name ?? "";
  const imageValue = editImage ?? session?.user?.image ?? "";
  const bioValue = editBio ?? savedBio;

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setSaveError("");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "avatars");
    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setEditImage(data.url);
      setSaved(false);
    } catch (err: any) {
      setSaveError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setSaveError("");
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nameValue, image: imageValue, bio: bioValue }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      await updateSession();
      setEditName(null);
      setEditImage(null);
      setEditBio(null);
      setSavedBio(bioValue);
      setSaved(true);
    } catch (err: any) {
      setSaveError(err.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (status === "loading" || (status === "authenticated" && bioLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-[#0f1113]">
        <p className="text-gray-400 dark:text-zinc-500">Loading...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <main className="min-h-screen bg-white dark:bg-[#0f1113]">
        <div className="mx-auto max-w-3xl flex flex-col min-h-screen">
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center mb-6">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#9ca3af"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <h1 className="text-xl font-semibold text-gray-800 dark:text-zinc-200 mb-2">
              Sign in to view your profile
            </h1>
            <p className="text-sm text-gray-500 dark:text-zinc-400 mb-6 max-w-sm">
              Sign in with Google to access your profile and apply to jobs.
            </p>
            <button
              onClick={() => signIn("google")}
              className="cursor-pointer hover:opacity-90 active:opacity-80 transition-opacity"
            >
              <img
                src="/google-signin-button.svg"
                alt="Sign in with Google"
                className="h-[40px]"
              />
            </button>
          </div>
        </div>
      </main>
    );
  }

  const user = session.user;

  return (
    <main className="min-h-screen bg-white dark:bg-[#0f1113]">
      <div className="mx-auto max-w-3xl flex flex-col min-h-screen">
        <div className="flex-1 px-6 py-10 flex flex-col gap-6">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-zinc-100">Edit profile</h1>
            <p className="text-sm text-gray-500 dark:text-zinc-400">Your name, photo and bio show on your feed profile and posts.</p>
          </div>
          <div className="flex flex-col gap-5 p-5 rounded-2xl border border-gray-200 dark:border-white/15 bg-gray-50/50 dark:bg-white/5">
            <div className="flex items-center gap-5">
              <div className="relative group">
                {imageValue ? (
                  <img
                    src={resolveImage(imageValue)}
                    alt="Preview"
                    className="w-20 h-20 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center text-2xl font-semibold text-gray-400 dark:text-zinc-500">
                    {nameValue?.[0]?.toUpperCase() || "?"}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  {uploading ? (
                    <svg className="w-6 h-6 text-white animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31.4" strokeLinecap="round" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
                      <circle cx="12" cy="13" r="4" />
                    </svg>
                  )}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
              </div>
              <div className="flex-1">
                <label className="text-xs font-medium text-gray-500 dark:text-zinc-400 mb-1 block">Name</label>
                <input
                  type="text"
                  value={nameValue}
                  onChange={(e) => { setEditName(e.target.value); setSaved(false); }}
                  maxLength={100}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-white/15 text-sm text-gray-800 dark:text-zinc-200 focus:outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 dark:focus:ring-white/10 bg-white dark:bg-[#0f1113]"
                />
                <p className="text-xs text-gray-400 dark:text-zinc-500 mt-1">{user?.email}</p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-gray-500 dark:text-zinc-400">Or pick an avatar</p>
              <div role="radiogroup" aria-label="Choose an avatar" className="grid grid-cols-5 gap-2 sm:grid-cols-8">
                {AVATARS.map((a, i) => {
                  const selected = avatarNumber(imageValue) === i + 1;
                  return (
                    <button
                      key={a.src}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={a.label}
                      title={a.label}
                      onClick={() => { setEditImage(avatarToken(i + 1)); setSaved(false); }}
                      className={`aspect-square rounded-full p-0.5 transition-all cursor-pointer ${
                        selected ? "ring-[3px] ring-green-500" : "ring-1 ring-gray-200 dark:ring-white/15 hover:ring-gray-400"
                      }`}
                    >
                      <img src={a.src} alt="" className="h-full w-full rounded-full bg-white dark:bg-[#0f1113]" />
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label htmlFor="profile-bio" className="text-xs font-medium text-gray-500 dark:text-zinc-400 mb-1 block">Bio (shown on your feed profile)</label>
              <textarea
                id="profile-bio"
                value={bioValue}
                onChange={(e) => { setEditBio(e.target.value); setSaved(false); }}
                maxLength={160}
                rows={2}
                placeholder="e.g. CS @ UofT '27 · looking for Summer 2027 SWE internships"
                className="w-full resize-none px-3 py-2 rounded-lg border border-gray-200 dark:border-white/15 text-sm text-gray-800 dark:text-zinc-200 focus:outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 dark:focus:ring-white/10 bg-white dark:bg-[#0f1113]"
              />
              <p className="text-xs text-gray-400 dark:text-zinc-500 text-right">{160 - bioValue.length}</p>
            </div>
            {saveError && (
              <p className="text-sm text-red-500">{saveError}</p>
            )}
            <div className="flex items-center gap-2">
              <button
                onClick={handleSave}
                disabled={saving || uploading || !nameValue.trim()}
                className="px-5 py-2 rounded-lg bg-gray-900 dark:bg-white text-white dark:text-black text-sm font-medium hover:bg-gray-800 dark:hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {saving ? "Saving..." : "Save"}
              </button>
              <button
                onClick={() => (window.history.length > 1 ? router.back() : router.push("/jobs"))}
                disabled={saving}
                className="px-5 py-2 rounded-lg border border-gray-200 dark:border-white/15 text-sm font-medium text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                {saved ? "Done" : "Cancel"}
              </button>
              {saved && <p className="text-sm text-green-600 dark:text-green-400">Saved</p>}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function ProfilePage() {
  return <ProfileContent />;
}
