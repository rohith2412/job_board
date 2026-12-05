"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import { Suspense, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AVATARS, avatarNumber, avatarToken, resolveImage } from "@/lib/avatars";
import ThemePicker from "@/components/ThemePicker";
import FeaturedProfileLink from "@/components/FeaturedProfileLink";

const REGION_LABELS: Record<string, string> = {
  US: "United States",
  CA: "Canada",
  CH: "Switzerland",
  GB: "United Kingdom",
  DE: "Germany",
  FR: "France",
  AU: "Australia",
  IN: "India",
  OTHER: "Other",
};

function ProfileContent() {
  const { data: session, status, update: updateSession } = useSession();
  const [region, setRegion] = useState<string>("");
  const [regionLoading, setRegionLoading] = useState(true);

  // ?edit=1 (from the feed's "Edit profile") opens the editor straight away.
  const searchParams = useSearchParams();
  const [editing, setEditing] = useState(() => searchParams.get("edit") === "1");
  // null means "unchanged": the form shows the saved value until the user edits it.
  const [editName, setEditName] = useState<string | null>(null);
  const [editImage, setEditImage] = useState<string | null>(null);
  const [editBio, setEditBio] = useState<string | null>(null);
  const [savedBio, setSavedBio] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [emailConsent, setEmailConsent] = useState(false);
  const [emailLoading, setEmailLoading] = useState(true);
  const [emailSaving, setEmailSaving] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") {
      setRegionLoading(false);
      return;
    }
    Promise.all([
      fetch("/api/user/region", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/user/consent", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/user/profile", { cache: "no-store" }).then((r): Promise<{ bio?: string }> => (r.ok ? r.json() : Promise.resolve({}))),
    ])
      .then(([regionData, consentData, profileData]) => {
        setSavedBio(profileData.bio ?? "");
        setRegion(regionData.region || "");
        setEmailConsent(!!consentData.consented);
        setRegionLoading(false);
        setEmailLoading(false);
      })
      .catch(() => {
        setRegionLoading(false);
        setEmailLoading(false);
      });
  }, [status]);

  function startEditing() {
    setEditName(null);
    setEditImage(null);
    setEditBio(null);
    setSaveError("");
    setEditing(true);
  }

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
      setEditing(false);
      window.location.reload();
    } catch (err: any) {
      setSaveError(err.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (status === "loading" || regionLoading) {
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
        <div className="flex-1 px-6 py-10 flex flex-col gap-8">
          {editing ? (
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
                    onChange={(e) => setEditName(e.target.value)}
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
                        onClick={() => setEditImage(avatarToken(i + 1))}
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
                  onChange={(e) => setEditBio(e.target.value)}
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
                  onClick={() => setEditing(false)}
                  disabled={saving}
                  className="px-5 py-2 rounded-lg border border-gray-200 dark:border-white/15 text-sm font-medium text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
          <div className="flex items-center gap-5">
            {user?.image ? (
              <img
                src={user.image}
                alt={user.name || "Profile"}
                className="w-20 h-20 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center text-2xl font-semibold text-gray-400 dark:text-zinc-500">
                {user?.name?.[0]?.toUpperCase() || "?"}
              </div>
            )}
            <div className="flex-1">
              <h1 className="text-xl font-bold text-gray-900 dark:text-zinc-100">
                {user?.name}
              </h1>
              <p className="text-sm text-gray-500 dark:text-zinc-400">{user?.email}</p>
              <p className="text-xs text-gray-400 dark:text-zinc-500 mt-1">
                {REGION_LABELS[region] || region}
              </p>
            </div>
            <button
              onClick={startEditing}
              className="p-2 rounded-lg text-gray-400 dark:text-zinc-500 hover:text-gray-600 dark:hover:text-zinc-400 hover:bg-gray-100 dark:hover:bg-white/10 transition-all cursor-pointer"
              title="Edit profile"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>
          </div>
          )}

          <FeaturedProfileLink />

          <Link
            href="/rank"
            className="flex items-center gap-4 p-5 rounded-2xl bg-gradient-to-r from-green-50 dark:from-green-500/10 to-emerald-50 dark:to-emerald-500/10 border border-green-100 dark:border-green-500/20 hover:border-green-200 dark:hover:border-green-500/30 hover:shadow-sm transition-all"
          >
            <div className="w-12 h-12 rounded-full bg-green-200 dark:bg-green-500/20 flex items-center justify-center shrink-0">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#166534"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </div>
            <div className="flex-1">
              <h2 className="text-base font-semibold text-gray-900 dark:text-zinc-100">
                Rate My Profile
              </h2>
              <p className="text-sm text-gray-500 dark:text-zinc-400 mt-0.5">
                Get an AI-powered score on your online presence
              </p>
            </div>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#9ca3af"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 18l6-6-6-6" />
            </svg>
          </Link>

          <div className="h-px bg-gray-100 dark:bg-white/10" />

          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider">
              Quick Links
            </h2>
            <Link
              href="/jobs"
              className="flex items-center justify-between p-4 rounded-xl border border-gray-100 dark:border-white/10 hover:border-gray-200 dark:hover:border-white/15 hover:shadow-sm transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                    <path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" />
                  </svg>
                </div>
                <span className="text-base font-medium text-gray-800 dark:text-zinc-200">
                  Browse Jobs
                </span>
              </div>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#9ca3af"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </Link>
            <Link
              href="/post-job"
              className="flex items-center justify-between p-4 rounded-xl border border-gray-100 dark:border-white/10 hover:border-gray-200 dark:hover:border-white/15 hover:shadow-sm transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#d97706"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </div>
                <span className="text-base font-medium text-gray-800 dark:text-zinc-200">
                  Post a Job
                </span>
              </div>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#9ca3af"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </Link>
            <Link
              href="/companies"
              className="flex items-center justify-between p-4 rounded-xl border border-gray-100 dark:border-white/10 hover:border-gray-200 dark:hover:border-white/15 hover:shadow-sm transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 21h18" />
                    <path d="M5 21V7l8-4v18" />
                    <path d="M19 21V11l-6-4" />
                    <path d="M9 9h1" />
                    <path d="M9 13h1" />
                    <path d="M9 17h1" />
                  </svg>
                </div>
                <span className="text-base font-medium text-gray-800 dark:text-zinc-200">
                  View Companies
                </span>
              </div>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#9ca3af"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </Link>
          </div>

          <div className="h-px bg-gray-100 dark:bg-white/10" />

          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider">
              Email Preferences
            </h2>
            <div className="flex items-center justify-between p-4 rounded-xl border border-gray-100 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 01-2.06 0L2 7" />
                  </svg>
                </div>
                <div>
                  <span className="text-base font-medium text-gray-800 dark:text-zinc-200">Job alert emails</span>
                  <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">Receive new job openings in your inbox</p>
                </div>
              </div>
              {emailLoading ? (
                <div className="w-11 h-6 rounded-full bg-gray-100 dark:bg-white/10 animate-pulse" />
              ) : (
                <button
                  onClick={async () => {
                    setEmailSaving(true);
                    const next = !emailConsent;
                    try {
                      await fetch("/api/user/consent", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ consented: next }),
                      });
                      setEmailConsent(next);
                    } catch {}
                    setEmailSaving(false);
                  }}
                  disabled={emailSaving}
                  className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                    emailConsent ? "bg-green-500" : "bg-gray-200 dark:bg-white/15"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      emailConsent ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              )}
            </div>
          </div>

          <div className="h-px bg-gray-100 dark:bg-white/10" />

          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider">
              Appearance
            </h2>
            <ThemePicker />
            <p className="text-xs text-gray-400 dark:text-zinc-500">Auto matches your device. Applies to Jobs, Feed and your profile.</p>
          </div>

          <div className="h-px bg-gray-100 dark:bg-white/10" />

          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors w-fit cursor-pointer"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Sign out
          </button>
        </div>
      </div>
    </main>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={null}>
      <ProfileContent />
    </Suspense>
  );
}
