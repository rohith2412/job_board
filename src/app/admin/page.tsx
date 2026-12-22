"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import Link from "next/link";
import AnalyticsDashboard from "@/components/admin/AnalyticsDashboard";
import JobReview from "@/components/admin/JobReview";
import CareerPages from "@/components/admin/CareerPages";
import AiContentToggle from "@/components/admin/AiContentToggle";
import FirewallPanel from "@/components/admin/FirewallPanel";
import PaymentsPanel from "@/components/admin/PaymentsPanel";

const ADMIN_EMAIL = "rohithra75@gmail.com";

interface User {
  email: string;
  name: string;
  image: string;
  password?: boolean;
  region?: string;
  lastLoginCity?: string;
  lastLoginCountry?: string;
  lastLoginRegion?: string;
  emailConsent?: boolean;
  postEmailsOff?: boolean;
  createdAt: string;
  // Where they signed up; estimated for accounts made before sign-ups recorded it.
  signupSource?: "feed" | "jobs";
  signupSourceEstimated?: boolean;
}

interface RatingItem {
  _id: string;
  userEmail: string;
  score: number;
  grade: string;
  summary: string;
  ratedAt: string;
}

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

interface PostedJob {
  slug: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  experienceType: string;
}

interface JobItem {
  slug: string;
  title: string;
  company: string;
  location: string;
  experienceType: string;
  featured: boolean;
  createdAt: string;
}

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States",
  CA: "Canada",
  GB: "United Kingdom",
  DE: "Germany",
  FR: "France",
  IN: "India",
  AU: "Australia",
  JP: "Japan",
  BR: "Brazil",
  NL: "Netherlands",
};

type Tab = "analytics" | "firewall" | "review" | "careers" | "users" | "bots" | "jobs" | "ratings" | "post" | "email" | "payments";

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: "analytics", label: "Analytics", icon: "chart" },
  { key: "firewall", label: "Firewall", icon: "shield" },
  { key: "review", label: "Review", icon: "inbox" },
  { key: "careers", label: "Career pages", icon: "globe" },
  { key: "users", label: "Users", icon: "users" },
  { key: "bots", label: "Bots", icon: "bot" },
  { key: "jobs", label: "Jobs", icon: "briefcase" },
  { key: "ratings", label: "Ratings", icon: "star" },
  { key: "post", label: "Post Job", icon: "plus" },
  { key: "email", label: "Email", icon: "mail" },
  { key: "payments", label: "Payments", icon: "card" },
];

const PHONE_TABS = TABS.filter((t) => ["analytics", "review", "jobs", "users"].includes(t.key));
const MORE_TABS = TABS.filter((t) => !["analytics", "review", "jobs", "users"].includes(t.key));

function TabIcon({ icon }: { icon: string }) {
  const props = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (icon) {
    case "chart":
      return <svg {...props}><path d="M18 20V10M12 20V4M6 20v-6" /></svg>;
    case "users":
      return <svg {...props}><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>;
    case "briefcase":
      return <svg {...props}><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" /></svg>;
    case "star":
      return <svg {...props}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>;
    case "plus":
      return <svg {...props}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>;
    case "bot":
      return <svg {...props}><rect x="4" y="8" width="16" height="12" rx="3" /><path d="M12 8V4M9 13h.01M15 13h.01M9 17h6" /></svg>;
    case "inbox":
      return <svg {...props}><path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z" /></svg>;
    case "send":
      return <svg {...props}><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>;
    case "refresh":
      return <svg {...props}><path d="M23 4v6h-6" /><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" /></svg>;
    case "more":
      return <svg {...props}><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></svg>;
    case "globe":
      return <svg {...props}><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" /></svg>;
    case "shield":
      return <svg {...props}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>;
    case "card":
      return <svg {...props}><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></svg>;
    case "mail":
      return <svg {...props}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 01-2.06 0L2 7" /></svg>;
    default:
      return null;
  }
}

export default function AdminPage() {
  const { data: session, status } = useSession();
  // The open tab is kept in the address (#firewall), so a reload or bookmark opens it again; Users otherwise.
  const [tab, setTab] = useState<Tab>(() => {
    const hash = typeof window === "undefined" ? "" : window.location.hash.slice(1);
    return TABS.some((t) => t.key === hash) ? (hash as Tab) : "users";
  });
  function go(next: Tab) {
    setTab(next);
    window.history.replaceState(null, "", `#${next}`);
  }
  const [moreOpen, setMoreOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [bots, setBots] = useState<(User & { bot: "official" | "ai" | "team" | "demo" })[]>([]);
  // Jobs are searched on the server, 50 at a time (there are over 13,000).
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [jobsTotal, setJobsTotal] = useState<number | null>(null);
  const [jobsMatching, setJobsMatching] = useState<number | null>(null);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [ratingsLoaded, setRatingsLoaded] = useState(false);
  const [ratings, setRatings] = useState<RatingItem[]>([]);
  const [error, setError] = useState("");
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);
  const [deletingUser, setDeletingUser] = useState<string | null>(null);
  const [deletingRating, setDeletingRating] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [userSource, setUserSource] = useState<"all" | "feed" | "jobs">("all");

  const [rawText, setRawText] = useState("");
  const [applyLink, setApplyLink] = useState("");
  const [posting, setPosting] = useState(false);
  const [postResult, setPostResult] = useState<{ success?: boolean; job?: PostedJob; error?: string } | null>(null);
  const [revalidating, setRevalidating] = useState(false);
  const [extractUrl, setExtractUrl] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState("");
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkUrls, setBulkUrls] = useState("");
  const [bulkJobs, setBulkJobs] = useState<{ url: string; data?: { title: string; company: string; location: string; salary: string; experienceType: string; snippet: string; applyUrl: string }; error?: string; posted?: boolean; postError?: string }[]>([]);
  const [bulkExtracting, setBulkExtracting] = useState(false);
  const [bulkPosting, setBulkPosting] = useState(false);
  const [sendingAlerts, setSendingAlerts] = useState(false);
  const [alertResult, setAlertResult] = useState<{ sent?: number; total?: number; errors?: string[]; message?: string } | null>(null);

  const isAdmin = session?.user?.email === ADMIN_EMAIL;
  // Reddit drafts waiting for review, shown as a badge on the Reddit link.
  const [redditWaiting, setRedditWaiting] = useState(0);

  useEffect(() => {
    if (!isAdmin) return;
    fetch("/api/admin/reddit-drafts?count=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setRedditWaiting(d.waiting || 0))
      .catch(() => {});
  }, [isAdmin]);

  // Everything loads in the background: the page shows at once and each list fills in when it arrives.
  useEffect(() => {
    if (!isAdmin) return;
    fetch("/api/admin/users")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setUsers(d.users || []);
        setBots(d.bots || []);
      })
      .catch(() => setError("Couldn't load users. Refresh to try again."))
      .finally(() => setUsersLoaded(true));
    fetch("/api/admin/ratings")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setRatings(d.ratings || []))
      .catch(() => setError("Couldn't load ratings. Refresh to try again."))
      .finally(() => setRatingsLoaded(true));
  }, [isAdmin]);

  // The Jobs tab searches on the server as you type (a moment after you stop). Elsewhere only the total is fetched.
  const jobsQuery = tab === "jobs" ? searchQuery.trim() : null;
  useEffect(() => {
    if (!isAdmin) return;
    let alive = true;
    const id = window.setTimeout(
      () => {
        if (jobsQuery !== null) setJobsLoading(true);
        fetch(`/api/admin/jobs?limit=${jobsQuery === null ? 0 : 50}&q=${encodeURIComponent(jobsQuery ?? "")}`)
          .then((r) => (r.ok ? r.json() : Promise.reject()))
          .then((d) => {
            if (!alive) return;
            if (jobsQuery !== null) setJobs(d.jobs || []);
            if (!jobsQuery) setJobsTotal(d.total ?? null);
            else setJobsMatching(d.total ?? null);
          })
          .catch(() => alive && jobsQuery !== null && setError("Couldn't load jobs. Refresh to try again."))
          .finally(() => alive && setJobsLoading(false));
      },
      jobsQuery ? 250 : 0,
    );
    return () => {
      alive = false;
      window.clearTimeout(id);
    };
  }, [isAdmin, jobsQuery]);

  async function loadMoreJobs() {
    setJobsLoading(true);
    try {
      const r = await fetch(`/api/admin/jobs?limit=50&skip=${jobs.length}&q=${encodeURIComponent(searchQuery.trim())}`);
      if (r.ok) {
        const d = await r.json();
        setJobs((prev) => [...prev, ...(d.jobs || []).filter((j: JobItem) => !prev.some((p) => p.slug === j.slug))]);
      }
    } catch {}
    setJobsLoading(false);
  }

  async function handleDeleteJob(slug: string) {
    if (!confirm(`Delete job "${slug}"? This cannot be undone.`)) return;
    setDeletingSlug(slug);
    try {
      const res = await fetch("/api/admin/delete-job", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (res.ok) {
        setJobs((prev) => prev.filter((j) => j.slug !== slug));
        setJobsTotal((t) => (t === null ? t : t - 1));
      }
    } catch {}
    setDeletingSlug(null);
  }

  async function handleDeleteUser(email: string) {
    if (!confirm(`Delete user "${email}" and all their data? This cannot be undone.`)) return;
    setDeletingUser(email);
    try {
      const res = await fetch("/api/admin/delete-user", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setUsers((prev) => prev.filter((u) => u.email !== email));
        setRatings((prev) => prev.filter((r) => r.userEmail !== email));
      }
    } catch {}
    setDeletingUser(null);
  }

  async function handleDeleteRating(id: string) {
    if (!confirm("Delete this rating? This cannot be undone.")) return;
    setDeletingRating(id);
    try {
      const res = await fetch("/api/admin/delete-rating", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) setRatings((prev) => prev.filter((r) => r._id !== id));
    } catch {}
    setDeletingRating(null);
  }

  async function handleSendAlerts() {
    if (!confirm("Send job alert emails to all consented users?")) return;
    setSendingAlerts(true);
    setAlertResult(null);
    try {
      const res = await fetch("/api/admin/send-alerts", { method: "POST" });
      const data = await res.json();
      setAlertResult(data);
    } catch {
      setAlertResult({ message: "Network error" });
    }
    setSendingAlerts(false);
  }

  async function handleRevalidate() {
    setRevalidating(true);
    try {
      await fetch("/api/admin/revalidate", { method: "POST" });
    } catch {}
    setRevalidating(false);
  }

  async function handleExtract() {
    if (!extractUrl.trim()) return;
    setExtracting(true);
    setExtractError("");
    try {
      const res = await fetch("/api/admin/extract-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: extractUrl }),
      });
      const data = await res.json();
      if (res.ok && data.data) {
        const d = data.data;
        setRawText(
          `${d.title}\n${d.company}\n${d.location}${d.salary ? "\n" + d.salary : ""}\n${d.experienceType}\n\n${d.snippet}`
        );
        setApplyLink(d.applyUrl || extractUrl);
        setExtractUrl("");
      } else {
        setExtractError(data.error || "Failed to extract job details");
      }
    } catch {
      setExtractError("Network error");
    }
    setExtracting(false);
  }

  async function handleBulkExtract() {
    const urls = bulkUrls.split("\n").map(u => u.trim()).filter(u => u.length > 0);
    if (urls.length === 0) return;
    setBulkExtracting(true);
    setBulkJobs([]);
    const results: typeof bulkJobs = [];
    for (const url of urls) {
      try {
        const res = await fetch("/api/admin/extract-job", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
        const data = await res.json();
        if (res.ok && data.data) {
          results.push({ url, data: data.data });
        } else {
          results.push({ url, error: data.error || "Failed to extract" });
        }
      } catch {
        results.push({ url, error: "Network error" });
      }
      setBulkJobs([...results]);
    }
    setBulkExtracting(false);
  }

  async function handleBulkPost() {
    setBulkPosting(true);
    const updated = [...bulkJobs];
    for (let i = 0; i < updated.length; i++) {
      const job = updated[i];
      if (!job.data || job.posted || job.error) continue;
      try {
        const rawText = `${job.data.title}\n${job.data.company}\n${job.data.location}${job.data.salary ? "\n" + job.data.salary : ""}\n${job.data.experienceType}\n\n${job.data.snippet}`;
        const res = await fetch("/api/admin/post-job", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rawText, applyLink: job.data.applyUrl || job.url }),
        });
        const data = await res.json();
        if (res.ok) {
          updated[i] = { ...updated[i], posted: true };
        } else {
          updated[i] = { ...updated[i], postError: data.error || "Failed to post" };
        }
      } catch {
        updated[i] = { ...updated[i], postError: "Network error" };
      }
      setBulkJobs([...updated]);
    }
    setBulkPosting(false);
  }

  function handleRemoveBulkJob(index: number) {
    setBulkJobs(prev => prev.filter((_, i) => i !== index));
  }

  async function handlePostJob() {
    if (!rawText.trim() || !applyLink.trim()) return;
    setPosting(true);
    setPostResult(null);
    try {
      const res = await fetch("/api/admin/post-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText, applyLink }),
      });
      const data = await res.json();
      if (res.ok) {
        setPostResult({ success: true, job: data.job });
        setRawText("");
        setApplyLink("");
      } else {
        setPostResult({ error: data.error || "Failed to post job" });
      }
    } catch {
      setPostResult({ error: "Network error" });
    }
    setPosting(false);
  }

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-[#0f1113]">
        <div className="w-8 h-8 border-2 border-gray-200 dark:border-zinc-800 border-t-gray-800 rounded-full animate-spin" />
      </div>
    );
  }

  if (!session || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-[#0f1113]">
        <div className="text-center">
          <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center mx-auto mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0110 0v4" />
            </svg>
          </div>
          <p className="text-xl font-semibold text-gray-800 dark:text-zinc-200 mb-2">Access Denied</p>
          <p className="text-sm text-gray-500 dark:text-zinc-400">You don&apos;t have permission to view this page.</p>
        </div>
      </div>
    );
  }

  const searchedUsers = searchQuery
    ? users.filter((u) => u.name?.toLowerCase().includes(searchQuery.toLowerCase()) || u.email?.toLowerCase().includes(searchQuery.toLowerCase()))
    : users;
  const sourceCounts = {
    all: searchedUsers.length,
    feed: searchedUsers.filter((u) => u.signupSource === "feed").length,
    jobs: searchedUsers.filter((u) => u.signupSource !== "feed").length,
  };
  const filteredUsers =
    userSource === "all" ? searchedUsers : searchedUsers.filter((u) => (u.signupSource === "feed" ? "feed" : "jobs") === userSource);
  const filteredRatings = searchQuery
    ? ratings.filter((r) => r.userEmail?.toLowerCase().includes(searchQuery.toLowerCase()))
    : ratings;

  return (
    <main className="min-h-screen bg-gray-50/50 dark:bg-white/[0.02] pb-[calc(72px+env(safe-area-inset-bottom))] sm:pb-0">
      <div className={`mx-auto ${tab === "analytics" || tab === "firewall" ? "max-w-6xl" : "max-w-4xl"} flex flex-col min-h-screen`}>
        {/* Header */}
        <div className="px-4 py-3 sm:px-6 sm:py-5 bg-white dark:bg-zinc-900/60 border-b border-gray-100 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-zinc-100 whitespace-nowrap">Admin</h1>
              <p className="hidden sm:block text-xs text-gray-400 dark:text-zinc-500 mt-0.5">reblet.com</p>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/admin/content"
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap"
              >
                LinkedIn content
              </Link>
              <Link
                href="/admin/team"
                className="text-xs font-medium text-gray-700 dark:text-zinc-300 bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/15 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap"
              >
                Team
              </Link>
              <Link
                href="/admin/reddit"
                className="inline-flex items-center text-xs font-medium text-orange-700 dark:text-orange-300 bg-orange-50 dark:bg-orange-500/10 hover:bg-orange-100 dark:hover:bg-orange-500/20 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap"
              >
                Reddit
                {redditWaiting > 0 && <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-orange-600 px-1.5 text-[11px] font-bold leading-5 text-white">{redditWaiting}</span>}
              </Link>
              <button
                onClick={handleRevalidate}
                disabled={revalidating}
                className="hidden sm:block text-xs font-medium text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200 bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/15 px-3 py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                title="Clear page cache so new data shows on the site"
              >
                {revalidating ? "Clearing..." : "Clear Cache"}
              </button>
              <div className="hidden sm:block text-right">
                <p className="text-xs font-medium text-gray-600 dark:text-zinc-400">{users.length} users</p>
                <p className="text-xs text-gray-400 dark:text-zinc-500">{jobsTotal === null ? "…" : jobsTotal.toLocaleString("en-US")} jobs</p>
              </div>
              <div className="hidden sm:flex w-8 h-8 rounded-full bg-green-100 dark:bg-green-500/15 items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-green-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Tab navigation */}
        <div className="hidden sm:block sticky top-0 z-30 bg-white dark:bg-zinc-900/60 border-b border-gray-100 dark:border-zinc-800 px-6">
          <div className="flex flex-wrap gap-1 py-2 -mx-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => { go(t.key); setSearchQuery(""); }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  tab === t.key
                    ? "bg-gray-900 dark:bg-white text-white dark:text-black"
                    : "text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-gray-700 dark:hover:text-zinc-300"
                }`}
              >
                <TabIcon icon={t.icon} />
                {t.label}
                {t.key === "users" && <span className="ml-0.5 text-[10px] opacity-70">{users.length}</span>}
                {t.key === "bots" && <span className="ml-0.5 text-[10px] opacity-70">{bots.length}</span>}
                {t.key === "jobs" && jobsTotal !== null && <span className="ml-0.5 text-[10px] opacity-70">{jobsTotal.toLocaleString("en-US")}</span>}
                {t.key === "ratings" && <span className="ml-0.5 text-[10px] opacity-70">{ratings.length}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Search bar (for users, jobs, ratings) */}
        {(tab === "users" || tab === "jobs" || tab === "ratings") && (
          <div className="px-4 sm:px-6 pt-4">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-500" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${tab}...`}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 text-sm text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:border-gray-300 dark:focus:border-zinc-600 focus:ring-2 focus:ring-gray-100 dark:focus:ring-white/10 transition-all"
              />
            </div>
          </div>
        )}

        {/* Analytics Tab */}
        {tab === "analytics" && (
          <div className="px-4 py-4 sm:px-6 sm:py-6">
            <AnalyticsDashboard />
          </div>
        )}

        {error && <p className="mx-4 mt-4 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300 sm:mx-6">{error}</p>}

        {tab === "firewall" && <FirewallPanel />}
        {tab === "payments" && <PaymentsPanel />}
        {tab === "review" && <JobReview />}
        {tab === "careers" && <CareerPages />}

        {tab === "bots" && (
          <div className="px-4 sm:px-6 py-4">
            <AiContentToggle />
            <p className="mb-3 text-xs text-gray-400 dark:text-zinc-500">
              Reblet&apos;s own account, the AI accounts and demo sample accounts. They aren&apos;t counted as users in the admin or analytics.
            </p>
            {bots.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-zinc-500 py-8 text-center">{usersLoaded ? "No bot accounts yet" : "Loading…"}</p>
            ) : (
              <div className="flex flex-col gap-2">
                {bots.map((b) => (
                  <div key={b.email} className="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-zinc-900/60 border border-gray-100 dark:border-zinc-800">
                    {b.image ? <img src={b.image} alt="" className="w-9 h-9 rounded-full bg-gray-50 dark:bg-white/[0.03]" /> : <div className="w-9 h-9 rounded-full bg-gray-100 dark:bg-white/10" />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900 dark:text-zinc-100">{b.name}</p>
                      <p className="truncate text-xs text-gray-400 dark:text-zinc-500">{b.email}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        b.bot === "ai" ? "bg-violet-100 text-violet-800" : b.bot === "official" ? "bg-green-200 dark:bg-green-500/25 text-green-900 dark:text-green-200" : b.bot === "team" ? "bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-zinc-300" : "bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {b.bot === "ai" ? "AI" : b.bot === "official" ? "Official" : b.bot === "team" ? "Team" : "Demo"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "users" && (
          <div className="px-4 sm:px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="inline-flex rounded-xl bg-gray-100 dark:bg-white/10 p-0.5">
                {(["all", "feed", "jobs"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setUserSource(s)}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-medium transition-colors cursor-pointer ${
                      userSource === s ? "bg-white dark:bg-white/15 text-gray-900 dark:text-zinc-100 shadow-sm" : "text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200"
                    }`}
                  >
                    {s === "all" ? "All" : s === "feed" ? "Feed" : "Jobs"}
                    <span className="ml-1.5 tabular-nums text-gray-400 dark:text-zinc-500">{sourceCounts[s]}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400 dark:text-zinc-500">{filteredUsers.length} {filteredUsers.length === 1 ? "user" : "users"}</p>
            </div>
            {filteredUsers.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-zinc-500 py-8 text-center">
                {!usersLoaded ? "Loading users…" : searchQuery ? "No users match your search" : userSource !== "all" ? `No users signed up from ${userSource === "feed" ? "the feed" : "jobs"}` : "No users yet"}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredUsers.map((user, i) => (
                  <div key={i} className="flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-gray-100 dark:border-zinc-800 hover:border-gray-200 dark:hover:border-zinc-700 transition-colors">
                    {user.image ? (
                      <img src={user.image} alt={user.name} className="w-10 h-10 rounded-full" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center text-gray-500 dark:text-zinc-400 text-sm font-semibold">
                        {user.name?.[0]?.toUpperCase() || "?"}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-gray-800 dark:text-zinc-200 truncate">{user.name}</p>
                        {user.email === ADMIN_EMAIL && (
                          <span className="text-[10px] font-bold text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-500/15 px-1.5 py-0.5 rounded">ADMIN</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-zinc-400 truncate">{user.email}</p>
                      {(user.lastLoginCity || user.lastLoginCountry) && (
                        <p className="text-[11px] text-gray-400 dark:text-zinc-500 mt-0.5">
                          {[user.lastLoginCity, user.lastLoginRegion, user.lastLoginCountry ? (COUNTRY_NAMES[user.lastLoginCountry] || user.lastLoginCountry) : ""].filter(Boolean).join(", ")}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-gray-400 dark:text-zinc-500">
                          {new Date(user.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                        {user.region && (
                          <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-1.5 py-0.5 rounded">
                            {REGION_LABELS[user.region] || user.region}
                          </span>
                        )}
                        {user.signupSource && (
                          <span
                            className="text-[10px] font-medium text-gray-600 dark:text-zinc-400 bg-gray-100 dark:bg-white/10 px-1.5 py-0.5 rounded"
                            title={user.signupSourceEstimated ? "Estimated: this account was made before sign-ups recorded where they came from" : "Signed up from here"}
                          >
                            {user.signupSource === "feed" ? "Feed" : "Jobs"}
                            {user.signupSourceEstimated && <span className="text-gray-400 dark:text-zinc-500"> · est.</span>}
                          </span>
                        )}
                      </div>
                    </div>
                    {user.email !== ADMIN_EMAIL && (
                      <button
                        onClick={() => handleDeleteUser(user.email)}
                        disabled={deletingUser === user.email}
                        className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50"
                        title="Delete user"
                      >
                        {deletingUser === user.email ? (
                          <div className="w-3.5 h-3.5 border-2 border-gray-300 dark:border-zinc-700 border-t-gray-600 rounded-full animate-spin" />
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                          </svg>
                        )}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Jobs Tab */}
        {tab === "jobs" && (
          <div className="px-4 sm:px-6 py-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-gray-400 dark:text-zinc-500">
                {searchQuery.trim() ? `${jobsMatching?.toLocaleString("en-US") ?? "…"} matching, newest first` : `${jobsTotal?.toLocaleString("en-US") ?? "…"} jobs, newest first`}
              </p>
              {jobsLoading && <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-200 border-t-gray-700 dark:border-zinc-800 dark:border-t-zinc-300" />}
            </div>
            {jobs.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-zinc-500 py-8 text-center">
                {jobsLoading ? "Loading jobs…" : searchQuery ? "No jobs match your search" : "No jobs yet"}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {jobs.map((job) => (
                  <div key={job.slug} className="flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-gray-100 dark:border-zinc-800 hover:border-gray-200 dark:hover:border-zinc-700 transition-colors">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 dark:text-zinc-200 truncate">{job.title}</p>
                      <p className="text-xs text-gray-500 dark:text-zinc-400 truncate">{job.company} · {job.location}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-gray-400 dark:text-zinc-500">
                          {new Date(job.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                        <span className="text-[10px] font-medium text-gray-500 dark:text-zinc-400 bg-gray-100 dark:bg-white/10 px-1.5 py-0.5 rounded">
                          {job.experienceType}
                        </span>
                        {job.featured && (
                          <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-500/15 px-1.5 py-0.5 rounded">FEATURED</span>
                        )}
                      </div>
                    </div>
                    <a
                      href={`/jobs/${job.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 dark:text-zinc-500 hover:text-blue-500 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors"
                      title="View job"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
                        <polyline points="15 3 21 3 21 9" />
                        <line x1="10" y1="14" x2="21" y2="3" />
                      </svg>
                    </a>
                    <button
                      onClick={() => handleDeleteJob(job.slug)}
                      disabled={deletingSlug === job.slug}
                      className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50"
                      title="Delete job"
                    >
                      {deletingSlug === job.slug ? (
                        <div className="w-3.5 h-3.5 border-2 border-gray-300 dark:border-zinc-700 border-t-gray-600 rounded-full animate-spin" />
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                        </svg>
                      )}
                    </button>
                  </div>
                ))}
                {jobs.length < ((searchQuery.trim() ? jobsMatching : jobsTotal) ?? 0) && (
                  <button
                    onClick={loadMoreJobs}
                    disabled={jobsLoading}
                    className="mt-1 rounded-xl border border-gray-200 bg-white py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300"
                  >
                    {jobsLoading ? "Loading…" : "Show 50 more"}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Ratings Tab */}
        {tab === "ratings" && (
          <div className="px-4 sm:px-6 py-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-gray-400 dark:text-zinc-500">{filteredRatings.length} {filteredRatings.length === 1 ? "rating" : "ratings"}</p>
            </div>
            {filteredRatings.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-zinc-500 py-8 text-center">
                {!ratingsLoaded ? "Loading ratings…" : searchQuery ? "No ratings match your search" : "No ratings yet"}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredRatings.map((rating) => {
                  const scoreColor = rating.score >= 80 ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10" : rating.score >= 60 ? "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10" : rating.score >= 40 ? "text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-500/10" : "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10";
                  return (
                    <div key={rating._id} className="flex items-start gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-gray-100 dark:border-zinc-800 hover:border-gray-200 dark:hover:border-zinc-700 transition-colors">
                      <div className={`shrink-0 w-12 h-12 rounded-xl flex flex-col items-center justify-center ${scoreColor}`}>
                        <span className="text-base font-bold leading-none">{rating.score}</span>
                        <span className="text-[9px] font-semibold mt-0.5">{rating.grade}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 dark:text-zinc-200 truncate">{rating.userEmail}</p>
                        <p className="text-xs text-gray-500 dark:text-zinc-400 line-clamp-2 mt-0.5">{rating.summary}</p>
                        <span className="text-[10px] text-gray-400 dark:text-zinc-500 mt-1 inline-block">
                          {new Date(rating.ratedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteRating(rating._id)}
                        disabled={deletingRating === rating._id}
                        className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50"
                        title="Delete rating"
                      >
                        {deletingRating === rating._id ? (
                          <div className="w-3.5 h-3.5 border-2 border-gray-300 dark:border-zinc-700 border-t-gray-600 rounded-full animate-spin" />
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                          </svg>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Email Tab */}
        {tab === "email" && (
          <div className="px-6 py-6 flex flex-col gap-5">
            <PostEmailList users={users} />
            <div className="bg-white dark:bg-zinc-900/60 rounded-2xl border border-gray-100 dark:border-zinc-800 p-5">
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Send Job Alerts</h2>
                <button
                  onClick={() => {
                    fetch("/api/admin/users").then(r => r.json()).then(data => {
                      if (data.users) setUsers(data.users);
                    }).catch(() => {});
                  }}
                  className="text-[11px] font-medium text-gray-400 dark:text-zinc-500 hover:text-gray-600 dark:hover:text-zinc-300 cursor-pointer"
                >
                  Refresh
                </button>
              </div>
              <p className="text-xs text-gray-500 dark:text-zinc-400 mb-4">
                Email the latest 5 jobs to all users who agreed to receive emails.
              </p>

              <div className="flex flex-wrap gap-3 mb-5">
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-100 dark:border-zinc-800 flex-1 min-w-[120px]">
                  <p className="text-lg font-bold text-gray-900 dark:text-zinc-100">{users.length}</p>
                  <p className="text-[10px] text-gray-500 dark:text-zinc-400">Total users</p>
                </div>
                <div className="p-3 rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-100 dark:border-green-500/20 flex-1 min-w-[120px]">
                  <p className="text-lg font-bold text-green-700 dark:text-green-400">{users.filter(u => u.emailConsent).length}</p>
                  <p className="text-[10px] text-green-600 dark:text-green-400">Consented to emails</p>
                </div>
              </div>

              {users.filter(u => u.emailConsent).length > 0 && (
                <div className="mb-4">
                  <p className="text-[11px] font-medium text-gray-400 dark:text-zinc-500 uppercase tracking-wider mb-2">Recipients</p>
                  <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
                    {users.filter(u => u.emailConsent).map((user, i) => (
                      <div key={i} className="flex items-center gap-2 py-1">
                        <div className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-500/15 flex items-center justify-center">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        </div>
                        <span className="text-xs text-gray-700 dark:text-zinc-300">{user.name}</span>
                        <span className="text-[10px] text-gray-400 dark:text-zinc-500">{user.email}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={handleSendAlerts}
                disabled={sendingAlerts || users.filter(u => u.emailConsent).length === 0}
                className={`w-full py-3.5 rounded-full text-sm font-semibold transition-all cursor-pointer border-2 border-black ${
                  sendingAlerts || users.filter(u => u.emailConsent).length === 0
                    ? "bg-gray-100 dark:bg-white/10 text-gray-400 dark:text-zinc-500 border-gray-200 dark:border-zinc-800 cursor-not-allowed shadow-none"
                    : "bg-green-300 text-black shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px]"
                }`}
              >
                {sendingAlerts
                  ? "Sending..."
                  : `Send to ${users.filter(u => u.emailConsent).length} users`}
              </button>

              {alertResult && (
                <div className={`mt-4 p-4 rounded-xl border ${
                  alertResult.sent && alertResult.sent > 0
                    ? "bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/30"
                    : "bg-yellow-50 dark:bg-yellow-500/10 border-yellow-200 dark:border-yellow-500/30"
                }`}>
                  {alertResult.sent !== undefined ? (
                    <>
                      <p className={`text-sm font-semibold ${alertResult.sent > 0 ? "text-green-800 dark:text-green-300" : "text-yellow-800 dark:text-yellow-300"}`}>
                        {alertResult.sent > 0
                          ? `Sent to ${alertResult.sent} of ${alertResult.total} users`
                          : alertResult.message || "No emails sent"}
                      </p>
                      {alertResult.errors && alertResult.errors.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs font-medium text-red-600 dark:text-red-400 mb-1">Errors:</p>
                          {alertResult.errors.map((err, i) => (
                            <p key={i} className="text-xs text-red-500 dark:text-red-400">{err}</p>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-yellow-800 dark:text-yellow-300">{alertResult.message}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Post Job Tab */}
        {tab === "post" && (
          <div className="px-6 py-6 flex flex-col gap-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300">Extract from URL</label>
                <button
                  onClick={() => { setBulkMode(!bulkMode); setBulkJobs([]); setBulkUrls(""); }}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 cursor-pointer"
                >
                  {bulkMode ? "Single URL" : "Bulk Import"}
                </button>
              </div>

              {!bulkMode ? (
                <>
                  <p className="text-xs text-gray-400 dark:text-zinc-500 mb-2">Paste a LinkedIn or job posting URL to auto-fill the form.</p>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={extractUrl}
                      onChange={(e) => setExtractUrl(e.target.value)}
                      placeholder="https://www.linkedin.com/jobs/view/..."
                      className="flex-1 rounded-xl border border-gray-200 dark:border-zinc-800 px-4 py-3 text-sm text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:border-gray-400 dark:focus:border-zinc-500 focus:ring-2 focus:ring-gray-100 dark:focus:ring-white/10 transition-all"
                    />
                    <button
                      onClick={handleExtract}
                      disabled={extracting || !extractUrl.trim()}
                      className={`px-5 py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        extracting || !extractUrl.trim()
                          ? "bg-gray-100 dark:bg-white/10 text-gray-400 dark:text-zinc-500 cursor-not-allowed"
                          : "bg-blue-600 text-white hover:bg-blue-700"
                      }`}
                    >
                      {extracting ? "Extracting..." : "Extract"}
                    </button>
                  </div>
                  {extractError && (
                    <p className="text-xs text-red-500 dark:text-red-400 mt-2">{extractError}</p>
                  )}
                </>
              ) : (
                <>
                  <p className="text-xs text-gray-400 dark:text-zinc-500 mb-2">Paste multiple URLs (one per line). AI will extract all jobs, then you can post them all at once.</p>
                  <textarea
                    value={bulkUrls}
                    onChange={(e) => setBulkUrls(e.target.value)}
                    placeholder={"https://www.linkedin.com/jobs/view/123...\nhttps://www.linkedin.com/jobs/view/456...\nhttps://www.linkedin.com/jobs/view/789..."}
                    rows={5}
                    className="w-full rounded-xl border border-gray-200 dark:border-zinc-800 px-4 py-3 text-sm text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:border-gray-400 dark:focus:border-zinc-500 focus:ring-2 focus:ring-gray-100 dark:focus:ring-white/10 transition-all resize-y mb-3"
                  />
                  <button
                    onClick={handleBulkExtract}
                    disabled={bulkExtracting || !bulkUrls.trim()}
                    className={`w-full py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                      bulkExtracting || !bulkUrls.trim()
                        ? "bg-gray-100 dark:bg-white/10 text-gray-400 dark:text-zinc-500 cursor-not-allowed"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    {bulkExtracting
                      ? `Extracting... (${bulkJobs.length}/${bulkUrls.split("\n").filter(u => u.trim()).length})`
                      : `Extract All (${bulkUrls.split("\n").filter(u => u.trim()).length} URLs)`}
                  </button>

                  {bulkJobs.length > 0 && (
                    <div className="mt-4 flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider">
                          Extracted Jobs ({bulkJobs.filter(j => j.data && !j.posted).length} ready)
                        </p>
                        {bulkJobs.some(j => j.posted) && (
                          <p className="text-xs text-green-600 dark:text-green-400 font-medium">
                            {bulkJobs.filter(j => j.posted).length} posted
                          </p>
                        )}
                      </div>
                      {bulkJobs.map((job, i) => (
                        <div
                          key={i}
                          className={`p-3 rounded-xl border text-sm ${
                            job.posted
                              ? "bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/30"
                              : job.error || job.postError
                              ? "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30"
                              : "bg-white dark:bg-zinc-900/60 border-gray-100 dark:border-zinc-800"
                          }`}
                        >
                          {job.data ? (
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-semibold text-gray-800 dark:text-zinc-200 truncate">{job.data.title}</p>
                                <p className="text-xs text-gray-500 dark:text-zinc-400 truncate">{job.data.company} · {job.data.location}</p>
                                {job.data.salary && <p className="text-xs text-gray-400 dark:text-zinc-500">{job.data.salary}</p>}
                                {job.posted && <p className="text-xs text-green-600 dark:text-green-400 font-medium mt-1">Posted!</p>}
                                {job.postError && <p className="text-xs text-red-500 dark:text-red-400 mt-1">{job.postError}</p>}
                              </div>
                              {!job.posted && !bulkPosting && (
                                <button
                                  onClick={() => handleRemoveBulkJob(i)}
                                  className="shrink-0 text-gray-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 cursor-pointer p-1"
                                  title="Remove"
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          ) : (
                            <div>
                              <p className="text-xs text-gray-500 dark:text-zinc-400 truncate">{job.url}</p>
                              <p className="text-xs text-red-500 dark:text-red-400">{job.error}</p>
                            </div>
                          )}
                        </div>
                      ))}

                      {bulkJobs.some(j => j.data && !j.posted) && !bulkExtracting && (
                        <button
                          onClick={handleBulkPost}
                          disabled={bulkPosting}
                          className={`w-full py-3.5 rounded-full text-sm font-semibold transition-all cursor-pointer border-2 border-black mt-2 ${
                            bulkPosting
                              ? "bg-gray-100 dark:bg-white/10 text-gray-400 dark:text-zinc-500 border-gray-200 dark:border-zinc-800 cursor-not-allowed shadow-none"
                              : "bg-green-300 text-black shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px]"
                          }`}
                        >
                          {bulkPosting
                            ? `Posting... (${bulkJobs.filter(j => j.posted).length}/${bulkJobs.filter(j => j.data).length})`
                            : `Post All (${bulkJobs.filter(j => j.data && !j.posted).length} jobs)`}
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {!bulkMode && (
              <>
                <div className="relative flex items-center">
                  <div className="flex-1 border-t border-gray-200 dark:border-zinc-800" />
                  <span className="px-3 text-xs text-gray-400 dark:text-zinc-500">or paste manually</span>
                  <div className="flex-1 border-t border-gray-200 dark:border-zinc-800" />
                </div>
              </>
            )}

            {!bulkMode && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">Job Description</label>
                  <p className="text-xs text-gray-400 dark:text-zinc-500 mb-2">Paste the full job posting from LinkedIn, Greenhouse, etc.</p>
                  <textarea
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder="Paste the entire job description here..."
                    rows={12}
                    className="w-full rounded-xl border border-gray-200 dark:border-zinc-800 px-4 py-3 text-sm text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:border-gray-400 dark:focus:border-zinc-500 focus:ring-2 focus:ring-gray-100 dark:focus:ring-white/10 transition-all resize-y"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">Apply Link</label>
                  <input
                    type="url"
                    value={applyLink}
                    onChange={(e) => setApplyLink(e.target.value)}
                    placeholder="https://careers.company.com/job/..."
                    className="w-full rounded-xl border border-gray-200 dark:border-zinc-800 px-4 py-3 text-sm text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:border-gray-400 dark:focus:border-zinc-500 focus:ring-2 focus:ring-gray-100 dark:focus:ring-white/10 transition-all"
                  />
                </div>

                <button
                  onClick={handlePostJob}
                  disabled={posting || !rawText.trim() || !applyLink.trim()}
                  className={`w-full py-3.5 rounded-full text-sm font-semibold transition-all cursor-pointer border-2 border-black ${
                    posting || !rawText.trim() || !applyLink.trim()
                      ? "bg-gray-100 dark:bg-white/10 text-gray-400 dark:text-zinc-500 border-gray-200 dark:border-zinc-800 cursor-not-allowed shadow-none"
                      : "bg-green-300 text-black shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px]"
                  }`}
                >
                  {posting ? "Processing with AI..." : "Post Job"}
                </button>

                {postResult?.success && postResult.job && (
                  <div className="p-4 rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30">
                    <p className="text-sm font-semibold text-green-800 dark:text-green-300 mb-2">Job posted successfully!</p>
                    <div className="text-sm text-green-700 dark:text-green-400 space-y-1">
                      <p><span className="font-medium">Title:</span> {postResult.job.title}</p>
                      <p><span className="font-medium">Company:</span> {postResult.job.company}</p>
                      <p><span className="font-medium">Location:</span> {postResult.job.location}</p>
                      {postResult.job.salary && <p><span className="font-medium">Salary:</span> {postResult.job.salary}</p>}
                      <p><span className="font-medium">Type:</span> {postResult.job.experienceType}</p>
                    </div>
                    <a
                      href={`/jobs/${postResult.job.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block mt-3 text-sm font-medium text-green-800 dark:text-green-300 underline underline-offset-4"
                    >
                      View job page
                    </a>
                  </div>
                )}

                {postResult?.error && (
                  <div className="p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30">
                    <p className="text-sm text-red-700 dark:text-red-300">{postResult.error}</p>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Phone navigation */}
      {moreOpen && (
        <div className="sm:hidden fixed inset-0 z-40 bg-black/30 dark:bg-black/60" onClick={() => setMoreOpen(false)}>
          <div
            className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white dark:bg-zinc-900/60 p-2 pb-[calc(80px+env(safe-area-inset-bottom))] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {MORE_TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => { go(t.key); setSearchQuery(""); setMoreOpen(false); }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium cursor-pointer ${tab === t.key ? "bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-zinc-100" : "text-gray-700 dark:text-zinc-300"}`}
              >
                <TabIcon icon={t.icon} />
                {t.label}
                {t.key === "ratings" && <span className="ml-auto text-xs text-gray-400 dark:text-zinc-500">{ratings.length}</span>}
              </button>
            ))}
            <Link href="/admin/content" className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-700 dark:text-zinc-300">
              <TabIcon icon="send" />
              LinkedIn content
            </Link>
            <Link href="/admin/team" className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-700 dark:text-zinc-300">
              <TabIcon icon="users" />
              Team accounts
            </Link>
            <Link href="/admin/reddit" className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-700 dark:text-zinc-300">
              <TabIcon icon="send" />
              Reddit drafts
              {redditWaiting > 0 && <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-orange-600 px-1.5 text-[11px] font-bold leading-5 text-white">{redditWaiting}</span>}
            </Link>
            <button
              onClick={() => { setMoreOpen(false); handleRevalidate(); }}
              disabled={revalidating}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-700 dark:text-zinc-300 cursor-pointer disabled:opacity-50"
            >
              <TabIcon icon="refresh" />
              {revalidating ? "Clearing cache..." : "Clear site cache"}
            </button>
          </div>
        </div>
      )}
      <nav className="sm:hidden fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 dark:border-zinc-800 bg-white/95 dark:bg-[#0f1113]/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5">
          {PHONE_TABS.map((t) => {
            const active = tab === t.key && !moreOpen;
            return (
              <button
                key={t.key}
                onClick={() => { go(t.key); setSearchQuery(""); setMoreOpen(false); window.scrollTo({ top: 0 }); }}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium cursor-pointer ${active ? "text-gray-900 dark:text-zinc-100" : "text-gray-400 dark:text-zinc-500"}`}
              >
                <span className={`flex h-7 w-12 items-center justify-center rounded-full ${active ? "bg-green-200 dark:bg-green-500/25" : ""}`}>
                  <TabIcon icon={t.icon} />
                </span>
                {t.label}
              </button>
            );
          })}
          <button
            onClick={() => setMoreOpen((o) => !o)}
            className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium cursor-pointer ${moreOpen || MORE_TABS.some((t) => t.key === tab) ? "text-gray-900 dark:text-zinc-100" : "text-gray-400 dark:text-zinc-500"}`}
          >
            <span className={`relative flex h-7 w-12 items-center justify-center rounded-full ${moreOpen || MORE_TABS.some((t) => t.key === tab) ? "bg-green-200 dark:bg-green-500/25" : ""}`}>
              <TabIcon icon="more" />
              {redditWaiting > 0 && <span aria-label={`${redditWaiting} Reddit drafts waiting`} className="absolute right-2 top-0.5 h-2.5 w-2.5 rounded-full bg-orange-600 ring-2 ring-white dark:ring-zinc-900" />}
            </span>
            More
          </button>
        </div>
      </nav>
    </main>
  );
}

// The addresses for the "someone posted on Reblet" emails sent from Gmail: every real user except those who
// unsubscribed at /unsubscribe/emails.
function PostEmailList({ users }: { users: User[] }) {
  const [copied, setCopied] = useState(false);
  const list = users.filter((u) => !u.postEmailsOff).map((u) => u.email);
  const off = users.length - list.length;

  return (
    <div className="bg-white dark:bg-zinc-900/60 rounded-2xl border border-gray-100 dark:border-zinc-800 p-5">
      <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100 mb-1">Post emails list</h2>
      <p className="text-xs text-gray-500 dark:text-zinc-400 mb-4">
        {list.length} users to email{off > 0 && `, ${off} unsubscribed`}. The unsubscribe link for the email is reblet.com/unsubscribe/emails
      </p>
      <button
        onClick={() => {
          navigator.clipboard.writeText(list.join(", ")).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          });
        }}
        disabled={list.length === 0}
        className="w-full py-3 rounded-full text-sm font-semibold border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-zinc-100 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer disabled:opacity-50"
      >
        {copied ? "Copied" : `Copy ${list.length} emails`}
      </button>
    </div>
  );
}
