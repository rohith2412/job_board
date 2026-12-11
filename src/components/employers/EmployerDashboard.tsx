"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { APPLICATION_STATUSES, STATUS_LABEL, type ApplicationStatus } from "@/lib/application-status";
import { slugifyCompany } from "@/lib/utils";
import type { AppEntry, CompanyInfo, Insights, PostedJob } from "./types";

// The employer's home on /employers once they're signed in and have a company: how their roles are doing,
// the roles themselves, the people who applied, and the company profile.

type Tab = "roles" | "applicants" | "company";
const TABS: { id: Tab; label: string }[] = [
  { id: "roles", label: "Roles" },
  { id: "applicants", label: "Applicants" },
  { id: "company", label: "Company" },
];

const STATUS_STYLE: Record<ApplicationStatus, string> = {
  new: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  reviewing: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  shortlisted: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  rejected: "bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-zinc-400",
  hired: "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300",
};

const CARD = "rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-[#0f1113]";
const BTN =
  "press inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-gray-200 px-3.5 text-sm font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 disabled:pointer-events-none disabled:opacity-50 dark:border-white/15 dark:text-zinc-300 dark:hover:border-white/25 dark:hover:bg-white/5";
const PRIMARY =
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-black bg-green-400 px-5 text-sm font-semibold text-black shadow-[0_3px_0_0_#000] transition-all hover:translate-y-[1px] hover:shadow-[0_2px_0_0_#000] active:translate-y-[3px] active:shadow-none";
const INPUT =
  "h-10 w-full rounded-full border border-gray-200 bg-white px-4 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-900 focus:outline-none dark:border-white/15 dark:bg-[#0f1113] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/50";

function Icon({ children, size = 18 }: { children: React.ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

const fmt = (n: number) => n.toLocaleString("en-US");
const shortDate = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const daysAgo = (d: string) => Math.floor((Date.now() - new Date(d).getTime()) / 86_400_000);
const statusOf = (a: AppEntry): ApplicationStatus => a.status ?? "new";
const jobUrl = (slug: string) => `https://www.reblet.com/jobs/${slug}`;

function Logo({ company, size = "md" }: { company: CompanyInfo; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-9 w-9 rounded-lg text-sm" : "h-12 w-12 rounded-xl text-lg";
  return company.logo ? (
    // eslint-disable-next-line @next/next/no-img-element -- uploaded logos live on our storage host
    <img src={company.logo} alt="" className={`${box} shrink-0 border border-gray-200 bg-white object-contain p-0.5 dark:border-white/10`} />
  ) : (
    <span className={`${box} flex shrink-0 items-center justify-center bg-gray-900 font-bold text-white dark:bg-white dark:text-gray-900`}>{company.name.charAt(0).toUpperCase()}</span>
  );
}

function StatusPill({ status }: { status: ApplicationStatus }) {
  return <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

// A yes/no question over the page, for actions that can't be undone. `confirmText` makes them type it first.
function ConfirmDialog({
  title,
  body,
  action,
  confirmText,
  busy,
  onConfirm,
  onClose,
}: {
  title: string;
  body: React.ReactNode;
  action: string;
  confirmText?: string;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState("");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const ready = !confirmText || typed.trim() === confirmText.trim();
  return (
    <div className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 backdrop-blur-[2px] sm:items-center" onClick={onClose}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className={`${CARD} sm:animate-pop-in w-full max-w-md p-6 shadow-xl`} onClick={(e) => e.stopPropagation()}>
        <h2 id="confirm-title" className="text-lg font-bold text-gray-900 dark:text-zinc-100">{title}</h2>
        <div className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-zinc-400">{body}</div>
        {confirmText && (
          <label className="mt-4 block">
            <span className="text-sm text-gray-600 dark:text-zinc-400">
              Type <span className="font-semibold text-gray-900 dark:text-zinc-100">{confirmText}</span> to confirm
            </span>
            <input autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} className={`${INPUT} mt-2 rounded-xl`} />
          </label>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className={BTN}>Cancel</button>
          <button
            type="button"
            disabled={!ready || busy}
            onClick={onConfirm}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-red-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:pointer-events-none disabled:opacity-40"
          >
            {busy ? "Deleting…" : action}
          </button>
        </div>
      </div>
    </div>
  );
}

// A small line of daily views over the last 30 days. Nothing when there were none.
function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values);
  if (!max) return null;
  const w = 100;
  const h = 24;
  const step = w / (values.length - 1);
  const points = values.map((v, i) => `${(i * step).toFixed(2)},${(h - (v / max) * (h - 2) - 1).toFixed(2)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="mt-2 h-6 w-full text-green-500" aria-hidden="true">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

function SummaryStrip({ items }: { items: { label: string; value: string; sub?: string; spark?: number[] }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-gray-200 bg-gray-200 md:grid-cols-4 dark:border-white/10 dark:bg-white/10">
      {items.map((it) => (
        <div key={it.label} className="bg-white px-4 py-3.5 sm:px-5 dark:bg-[#0f1113]">
          <dt className="text-xs text-gray-500 dark:text-zinc-400">{it.label}</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums tracking-tight text-gray-900 dark:text-zinc-100">{it.value}</dd>
          {it.sub && <dd className="text-xs text-gray-400 dark:text-zinc-500">{it.sub}</dd>}
          {it.spark && <dd><Sparkline values={it.spark} /></dd>}
        </div>
      ))}
    </dl>
  );
}

export default function EmployerDashboard({
  company,
  jobs,
  applications,
  onNewJob,
  onEditJob,
  onDuplicateJob,
  onEditCompany,
  onChanged,
  onCompanyDeleted,
}: {
  company: CompanyInfo;
  jobs: PostedJob[];
  applications: AppEntry[];
  onNewJob: () => void;
  onEditJob: (job: PostedJob) => void;
  onDuplicateJob: (job: PostedJob) => void;
  onEditCompany: () => void;
  onChanged: () => void;
  onCompanyDeleted: () => void;
}) {
  const [tab, setTabState] = useState<Tab>(() => {
    const h = typeof window !== "undefined" ? window.location.hash.slice(1) : "";
    return TABS.some((t) => t.id === h) ? (h as Tab) : "roles";
  });
  const setTab = (t: Tab) => {
    setTabState(t);
    history.replaceState(null, "", t === "roles" ? window.location.pathname : `#${t}`);
    window.scrollTo({ top: 0 });
  };

  const [insights, setInsights] = useState<Insights | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/company/insights")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && d && setInsights(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [jobs.length]);

  // Changes made here show at once; the server copy catches up on the next load.
  const [appEdits, setAppEdits] = useState<Record<string, Partial<AppEntry>>>({});
  const [jobEdits, setJobEdits] = useState<Record<string, Partial<PostedJob>>>({});
  const apps = useMemo(() => applications.map((a) => ({ ...a, ...appEdits[a._id] })), [applications, appEdits]);
  const roles = useMemo(() => jobs.map((j) => ({ ...j, ...jobEdits[j.slug] })), [jobs, jobEdits]);

  const [toast, setToast] = useState("");
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const [confirm, setConfirm] = useState<null | { kind: "job"; job: PostedJob } | { kind: "company" }>(null);
  const [busy, setBusy] = useState(false);

  const live = roles.filter((j) => j.featured);
  const newThisWeek = apps.filter((a) => daysAgo(a.createdAt) < 7).length;
  const toReview = apps.filter((a) => statusOf(a) === "new").length;
  const views30 = insights ? insights.daily.reduce((s, d) => s + d.views, 0) : null;
  const clicks30 = insights ? insights.daily.reduce((s, d) => s + d.clicks, 0) : null;

  async function toggleLive(job: PostedJob) {
    setJobEdits((e) => ({ ...e, [job.slug]: { ...e[job.slug], featured: !job.featured } }));
    const res = await fetch("/api/company/jobs", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: job.slug, featured: !job.featured }),
    }).catch(() => null);
    if (!res?.ok) {
      setJobEdits((e) => ({ ...e, [job.slug]: { ...e[job.slug], featured: job.featured } }));
      setToast("Couldn't update that role. Try again.");
      return;
    }
    setToast(job.featured ? "Hidden from the job board" : "Live on the job board");
  }

  async function copyLink(slug: string) {
    try {
      await navigator.clipboard.writeText(jobUrl(slug));
      setToast("Link copied");
    } catch {
      setToast(jobUrl(slug));
    }
  }

  async function updateApp(app: AppEntry, change: Partial<Pick<AppEntry, "status" | "employerNote">>) {
    const before = { status: app.status, employerNote: app.employerNote };
    setAppEdits((e) => ({ ...e, [app._id]: { ...e[app._id], ...change } }));
    const res = await fetch("/api/company/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: app._id, ...change }),
    }).catch(() => null);
    if (!res?.ok) {
      setAppEdits((e) => ({ ...e, [app._id]: { ...e[app._id], ...before } }));
      setToast("Couldn't save that. Try again.");
      return false;
    }
    return true;
  }

  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm.kind === "job") {
        const res = await fetch(`/api/company/jobs?slug=${encodeURIComponent(confirm.job.slug)}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
        setToast("Role deleted");
        setConfirm(null);
        onChanged();
      } else {
        const res = await fetch("/api/company", { method: "DELETE" });
        if (!res.ok) throw new Error();
        setConfirm(null);
        onCompanyDeleted();
      }
    } catch {
      setToast("Couldn't delete. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const missing = [!company.logo && "logo", !company.description.trim() && "description", !company.website.trim() && "website"].filter(Boolean) as string[];
  const publicPath = `/companies/${slugifyCompany(company.name)}`;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-8 sm:px-6 lg:pt-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <Logo company={company} />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold tracking-tight text-gray-900 dark:text-zinc-100">{company.name}</h1>
            <Link href={publicPath} className="text-sm text-gray-500 underline-offset-2 hover:text-gray-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100">
              reblet.com{publicPath}
            </Link>
          </div>
        </div>
        <button type="button" onClick={onNewJob} className={PRIMARY}>
          <Icon size={16}><path d="M12 5v14M5 12h14" /></Icon>
          Post a role
        </button>
      </div>

      {missing.length > 0 && (
        <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
          Your company has no {missing.length > 1 ? `${missing.slice(0, -1).join(", ")} or ${missing[missing.length - 1]}` : missing[0]} yet. Candidates see it on every role.
          <button type="button" onClick={onEditCompany} className="cursor-pointer font-semibold underline underline-offset-2">
            Add it
          </button>
        </p>
      )}

      <div className="mt-6">
        <SummaryStrip
          items={[
            { label: "Live roles", value: fmt(live.length), sub: roles.length > live.length ? `${roles.length - live.length} hidden` : "all live" },
            { label: "Views, 30 days", value: views30 === null ? "–" : fmt(views30), spark: insights?.daily.map((d) => d.views) },
            { label: "Apply clicks, 30 days", value: clicks30 === null ? "–" : fmt(clicks30), sub: "to your own apply links" },
            { label: "Applicants", value: fmt(apps.length), sub: toReview ? `${toReview} to review` : newThisWeek ? `${newThisWeek} this week` : "none waiting" },
          ]}
        />
      </div>

      <nav aria-label="Dashboard" className="mt-8 border-b border-gray-200 dark:border-white/10">
        <ul className="-mb-px flex gap-6">
          {TABS.map((t) => {
            const count = t.id === "roles" ? roles.length : t.id === "applicants" ? apps.length : null;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => setTab(t.id)}
                  aria-current={tab === t.id ? "page" : undefined}
                  className={`flex h-11 cursor-pointer items-center gap-1.5 border-b-2 text-sm font-medium transition-colors ${
                    tab === t.id
                      ? "border-gray-900 text-gray-900 dark:border-white dark:text-zinc-100"
                      : "border-transparent text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`}
                >
                  {t.label}
                  {count !== null && <span className="tabular-nums text-gray-400 dark:text-zinc-500">{count}</span>}
                  {t.id === "applicants" && toReview > 0 && <span className="h-1.5 w-1.5 rounded-full bg-blue-500" aria-label={`${toReview} to review`} />}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div key={tab} className="animate-fade-in min-w-0 pt-6">
          {tab === "roles" && (
            <Roles
              roles={roles}
              insights={insights}
              onNewJob={onNewJob}
              onEdit={onEditJob}
              onDuplicate={onDuplicateJob}
              onToggle={toggleLive}
              onCopy={copyLink}
              onDelete={(job) => setConfirm({ kind: "job", job })}
              onApplicants={() => setTab("applicants")}
            />
          )}
          {tab === "applicants" && <Applicants apps={apps} roles={roles} company={company} onUpdate={updateApp} onToast={setToast} />}
          {tab === "company" && (
            <CompanyPanel company={company} roles={roles} apps={apps} onEdit={onEditCompany} onDelete={() => setConfirm({ kind: "company" })} />
          )}
      </div>

      {confirm?.kind === "job" && (
        <ConfirmDialog
          title="Delete this role?"
          body={
            <>
              <span className="font-semibold text-gray-900 dark:text-zinc-100">{confirm.job.title}</span> will be removed from Reblet
              {confirm.job.applicationCount > 0 ? `, along with its ${confirm.job.applicationCount} application${confirm.job.applicationCount === 1 ? "" : "s"}` : ""}. This can&apos;t be undone. To take it down for now, hide it instead.
            </>
          }
          action="Delete role"
          busy={busy}
          onConfirm={runConfirm}
          onClose={() => setConfirm(null)}
        />
      )}
      {confirm?.kind === "company" && (
        <ConfirmDialog
          title="Delete your company?"
          body={
            <>
              This removes your company profile, all {roles.length} of your role{roles.length === 1 ? "" : "s"} and every application to them. Your Reblet account stays. This can&apos;t be undone.
            </>
          }
          action="Delete company"
          confirmText={company.name}
          busy={busy}
          onConfirm={runConfirm}
          onClose={() => setConfirm(null)}
        />
      )}

      {toast && (
        <div role="status" className="animate-fade-in above-tabbar fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <span className="max-w-full truncate rounded-full bg-gray-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg dark:bg-white dark:text-gray-900">{toast}</span>
        </div>
      )}
    </div>
  );
}

// ---- Roles ---------------------------------------------------------------------------------------------

function RoleMenu({
  job,
  onEdit,
  onDuplicate,
  onToggle,
  onCopy,
  onDelete,
}: {
  job: PostedJob;
  onEdit: () => void;
  onDuplicate: () => void;
  onToggle: () => void;
  onCopy: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("click", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", close);
    };
  }, [open]);
  const item = "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-zinc-300 dark:hover:bg-white/10";
  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`More actions for ${job.title}`}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className="press flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 dark:text-zinc-400 dark:hover:bg-white/10"
      >
        <Icon><circle cx="12" cy="5" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="12" cy="19" r="1" /></Icon>
      </button>
      {open && (
        <div role="menu" className={`${CARD} sm:animate-pop-in absolute right-0 top-10 z-30 w-52 p-1.5 shadow-lg`} onClick={(e) => e.stopPropagation()}>
          {[
            { label: "Edit", icon: <path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />, run: onEdit },
            { label: "Duplicate", icon: <><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 012-2h10" /></>, run: onDuplicate },
            { label: "Copy link", icon: <><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" /></>, run: onCopy },
            {
              label: job.featured ? "Hide from job board" : "Make live",
              icon: job.featured ? <><path d="M17.94 17.94A10 10 0 0112 20c-7 0-10-8-10-8a18 18 0 015.06-5.94M9.9 4.24A9 9 0 0112 4c7 0 10 8 10 8a18 18 0 01-2.16 3.19M1 1l22 22" /></> : <><path d="M1 12s3-8 11-8 11 8 11 8-3 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
              run: onToggle,
            },
          ].map((a) => (
            <button
              key={a.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                a.run();
              }}
              className={item}
            >
              <Icon size={16}>{a.icon}</Icon>
              {a.label}
            </button>
          ))}
          <Link href={`/jobs/${job.slug}`} role="menuitem" className={item}>
            <Icon size={16}><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" /></Icon>
            View on Reblet
          </Link>
          <div className="my-1 h-px bg-gray-100 dark:bg-white/10" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
            className={`${item} !text-red-600 hover:!bg-red-50 dark:!text-red-400 dark:hover:!bg-red-500/10`}
          >
            <Icon size={16}><path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" /></Icon>
            Delete role
          </button>
        </div>
      )}
    </div>
  );
}

function Roles({
  roles,
  insights,
  onNewJob,
  onEdit,
  onDuplicate,
  onToggle,
  onCopy,
  onDelete,
  onApplicants,
}: {
  roles: PostedJob[];
  insights: Insights | null;
  onNewJob: () => void;
  onEdit: (job: PostedJob) => void;
  onDuplicate: (job: PostedJob) => void;
  onToggle: (job: PostedJob) => void;
  onCopy: (slug: string) => void;
  onDelete: (job: PostedJob) => void;
  onApplicants: () => void;
}) {
  const [filter, setFilter] = useState<"all" | "live" | "hidden">("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"newest" | "views" | "applicants">("newest");
  const q = query.trim().toLowerCase();
  const shown = roles
    .filter((r) => (filter === "all" ? true : filter === "live" ? r.featured : !r.featured))
    .filter((r) => !q || `${r.title} ${r.location} ${r.experienceType}`.toLowerCase().includes(q))
    .sort((a, b) =>
      sort === "views"
        ? (insights?.perJob[b.slug]?.views ?? 0) - (insights?.perJob[a.slug]?.views ?? 0)
        : sort === "applicants"
          ? b.applicationCount - a.applicationCount
          : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  const counts = { all: roles.length, live: roles.filter((r) => r.featured).length, hidden: roles.filter((r) => !r.featured).length };

  if (roles.length === 0)
    return (
      <div className={`${CARD} flex flex-col items-center gap-4 px-6 py-16 text-center`}>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-400">
          <Icon size={22}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2" /></Icon>
        </span>
        <div>
          <p className="text-base font-semibold text-gray-900 dark:text-zinc-100">No roles yet</p>
          <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">Post your first role and it&apos;s live on the job board right away.</p>
        </div>
        <button type="button" onClick={onNewJob} className={PRIMARY}>Post a role</button>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div role="tablist" className="flex shrink-0 rounded-full border border-gray-200 p-0.5 dark:border-white/15">
          {(["all", "live", "hidden"] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`h-8 flex-1 cursor-pointer rounded-full px-3.5 text-sm font-medium capitalize transition-colors sm:flex-none ${filter === f ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100"}`}
            >
              {f} <span className="tabular-nums opacity-60">{counts[f]}</span>
            </button>
          ))}
        </div>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search roles" aria-label="Search roles" className={INPUT} />
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort roles" className={`${INPUT} shrink-0 cursor-pointer sm:w-44`}>
          <option value="newest">Newest first</option>
          <option value="views">Most viewed</option>
          <option value="applicants">Most applicants</option>
        </select>
      </div>

      <div className={`${CARD} overflow-visible`}>
        <div className="hidden grid-cols-[minmax(0,1fr)_90px_90px_90px_44px] gap-3 border-b border-gray-100 px-5 py-3 text-xs font-medium text-gray-400 md:grid dark:border-white/10 dark:text-zinc-500">
          <span>Role</span>
          <span className="text-right">Views (30d)</span>
          <span className="text-right">Apply clicks</span>
          <span className="text-right">Applicants</span>
          <span />
        </div>
        {shown.length === 0 && <p className="px-5 py-10 text-center text-sm text-gray-500 dark:text-zinc-400">No roles match.</p>}
        <ul className="divide-y divide-gray-100 dark:divide-white/10">
          {shown.map((r) => {
            const stat = insights?.perJob[r.slug];
            return (
              <li key={r.slug} className="grid grid-cols-[minmax(0,1fr)_44px] items-center gap-3 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_90px_90px_90px_44px]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${r.featured ? "bg-green-500" : "bg-gray-300 dark:bg-zinc-600"}`} title={r.featured ? "Live" : "Hidden"} />
                    <button type="button" onClick={() => onEdit(r)} className="cursor-pointer truncate text-left text-sm font-semibold text-gray-900 hover:underline dark:text-zinc-100">
                      {r.title}
                    </button>
                  </div>
                  <p className="mt-1 truncate pl-4 text-xs text-gray-500 dark:text-zinc-400">
                    {[r.featured ? "Live" : "Hidden", r.experienceType, r.location, r.salary, `posted ${shortDate(r.createdAt)}`].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-2 flex gap-4 pl-4 text-xs tabular-nums text-gray-600 md:hidden dark:text-zinc-400">
                    <span>{stat ? fmt(stat.views) : "–"} views</span>
                    <span>{stat ? fmt(stat.clicks) : "–"} clicks</span>
                    <button type="button" onClick={onApplicants} className="cursor-pointer underline-offset-2 hover:underline">{fmt(r.applicationCount)} applied</button>
                  </p>
                </div>
                <span className="hidden text-right text-sm tabular-nums text-gray-700 md:block dark:text-zinc-300">{stat ? fmt(stat.views) : "–"}</span>
                <span className="hidden text-right text-sm tabular-nums text-gray-700 md:block dark:text-zinc-300">{stat ? fmt(stat.clicks) : "–"}</span>
                <button type="button" onClick={onApplicants} className="hidden cursor-pointer text-right text-sm tabular-nums text-gray-700 hover:underline md:block dark:text-zinc-300">
                  {fmt(r.applicationCount)}
                </button>
                <RoleMenu job={r} onEdit={() => onEdit(r)} onDuplicate={() => onDuplicate(r)} onToggle={() => onToggle(r)} onCopy={() => onCopy(r.slug)} onDelete={() => onDelete(r)} />
              </li>
            );
          })}
        </ul>
      </div>
      <p className="text-xs text-gray-400 dark:text-zinc-500">Views and Apply clicks count real visitors over the last 30 days. Apply clicks are people who went to your own apply link.</p>
    </div>
  );
}

// ---- Applicants ----------------------------------------------------------------------------------------

function toCsv(rows: string[][]) {
  return rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
}

function Applicants({
  apps,
  roles,
  company,
  onUpdate,
  onToast,
}: {
  apps: AppEntry[];
  roles: PostedJob[];
  company: CompanyInfo;
  onUpdate: (app: AppEntry, change: Partial<Pick<AppEntry, "status" | "employerNote">>) => Promise<boolean>;
  onToast: (t: string) => void;
}) {
  const [status, setStatus] = useState<ApplicationStatus | "all">("all");
  const [role, setRole] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const inRole = apps.filter((a) => role === "all" || a.jobSlug === role);
  const shown = inRole
    .filter((a) => status === "all" || statusOf(a) === status)
    .filter((a) => !q || `${a.applicantName} ${a.applicantEmail} ${a.note}`.toLowerCase().includes(q));
  const selected = shown.find((a) => a._id === selectedId) ?? null;

  function exportCsv() {
    const rows = [
      ["Name", "Email", "Role", "Status", "Applied", "Resume", "Their note", "Your notes"],
      ...shown.map((a) => [a.applicantName, a.applicantEmail, a.jobTitle, STATUS_LABEL[statusOf(a)], new Date(a.createdAt).toISOString().slice(0, 10), a.resumeUrl, a.note, a.employerNote ?? ""]),
    ];
    const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slugifyCompany(company.name)}-applicants.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onToast(`Exported ${shown.length} applicant${shown.length === 1 ? "" : "s"}`);
  }

  if (apps.length === 0)
    return (
      <div className={`${CARD} flex flex-col items-center gap-3 px-6 py-16 text-center`}>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
          <Icon size={22}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0113 0" /></Icon>
        </span>
        <p className="text-base font-semibold text-gray-900 dark:text-zinc-100">No applicants yet</p>
        <p className="max-w-sm text-sm text-gray-500 dark:text-zinc-400">
          People who apply on Reblet show up here with their resume and note. Roles with your own apply link send people to your site instead.
        </p>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
        {(["all", ...APPLICATION_STATUSES] as const).map((s) => {
          const n = s === "all" ? inRole.length : inRole.filter((a) => statusOf(a) === s).length;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              aria-pressed={status === s}
              className={`h-8 shrink-0 cursor-pointer rounded-full border px-3.5 text-sm font-medium transition-colors ${status === s ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900" : "border-gray-200 text-gray-600 hover:border-gray-300 dark:border-white/15 dark:text-zinc-400 dark:hover:border-white/25"}`}
            >
              {s === "all" ? "All" : STATUS_LABEL[s]} <span className="tabular-nums opacity-60">{n}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email or note" aria-label="Search applicants" className={INPUT} />
        <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role" className={`${INPUT} shrink-0 cursor-pointer sm:w-56`}>
          <option value="all">All roles</option>
          {roles.map((r) => (
            <option key={r.slug} value={r.slug}>{r.title}</option>
          ))}
        </select>
        <button type="button" onClick={exportCsv} disabled={shown.length === 0} className={`${BTN} h-10 shrink-0`}>
          <Icon size={16}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" /></Icon>
          Export CSV
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <ul className={`${CARD} divide-y divide-gray-100 self-start dark:divide-white/10`}>
          {shown.length === 0 && <li className="px-5 py-10 text-center text-sm text-gray-500 dark:text-zinc-400">No applicants match.</li>}
          {shown.map((a) => (
            <li key={a._id}>
              <button
                type="button"
                onClick={() => setSelectedId(a._id === selectedId ? null : a._id)}
                aria-expanded={a._id === selectedId}
                className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left transition-colors first:rounded-t-2xl last:rounded-b-2xl ${a._id === selectedId ? "bg-gray-50 dark:bg-white/[0.04]" : "hover:bg-gray-50 dark:hover:bg-white/[0.03]"}`}
              >
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600 dark:bg-white/10 dark:text-zinc-300">
                  {a.applicantName.charAt(0).toUpperCase()}
                  {statusOf(a) === "new" && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-blue-500 dark:border-[#0f1113]" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-gray-900 dark:text-zinc-100">{a.applicantName}</span>
                  <span className="block truncate text-xs text-gray-500 dark:text-zinc-400">{a.jobTitle} · {shortDate(a.createdAt)}</span>
                </span>
                <StatusPill status={statusOf(a)} />
              </button>
              {/* On narrower screens the details open under the person */}
              {a._id === selectedId && (
                <div className="border-t border-gray-100 p-4 xl:hidden dark:border-white/10">
                  <ApplicantDetail key={a._id} app={a} company={company} onUpdate={onUpdate} onToast={onToast} />
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="hidden self-start xl:sticky xl:top-[calc(var(--header-h)+24px)] xl:block">
          {selected ? (
            <div className={`${CARD} p-5`}>
              <ApplicantDetail key={selected._id} app={selected} company={company} onUpdate={onUpdate} onToast={onToast} />
            </div>
          ) : (
            <div className={`${CARD} flex h-64 items-center justify-center p-6 text-center text-sm text-gray-500 dark:text-zinc-400`}>Pick someone to see their application.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function ApplicantDetail({
  app,
  company,
  onUpdate,
  onToast,
}: {
  app: AppEntry;
  company: CompanyInfo;
  onUpdate: (app: AppEntry, change: Partial<Pick<AppEntry, "status" | "employerNote">>) => Promise<boolean>;
  onToast: (t: string) => void;
}) {
  const [notes, setNotes] = useState(app.employerNote ?? "");
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const current = statusOf(app);
  const subject = encodeURIComponent(`Your application for ${app.jobTitle} at ${company.name}`);

  async function saveNotes() {
    if (notes === (app.employerNote ?? "")) return;
    setSaved("saving");
    const ok = await onUpdate(app, { employerNote: notes });
    setSaved(ok ? "saved" : "idle");
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-100 text-lg font-bold text-gray-600 dark:bg-white/10 dark:text-zinc-300">{app.applicantName.charAt(0).toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold text-gray-900 dark:text-zinc-100">{app.applicantName}</p>
          <p className="truncate text-sm text-gray-500 dark:text-zinc-400">{app.applicantEmail}</p>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-zinc-500">
            Applied for {app.jobTitle} on {new Date(app.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <a href={`mailto:${app.applicantEmail}?subject=${subject}`} className={BTN}>
          <Icon size={16}><path d="M4 4h16v16H4z" /><path d="M22 6l-10 7L2 6" /></Icon>
          Email
        </a>
        {app.resumeUrl && (
          <a href={app.resumeUrl} target="_blank" rel="noopener noreferrer" className={BTN}>
            <Icon size={16}><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></Icon>
            Resume
          </a>
        )}
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(app.applicantEmail).then(
              () => onToast("Email copied"),
              () => onToast(app.applicantEmail)
            );
          }}
          className={BTN}
        >
          <Icon size={16}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 012-2h10" /></Icon>
          Copy email
        </button>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">Stage</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {APPLICATION_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={current === s}
              onClick={() => current !== s && onUpdate(app, { status: s }).then((ok) => ok && onToast(`Moved to ${STATUS_LABEL[s]}`))}
              className={`h-8 cursor-pointer rounded-full px-3 text-sm font-medium transition-all ${current === s ? `${STATUS_STYLE[s]} ring-2 ring-current/30` : "border border-gray-200 text-gray-600 hover:border-gray-300 dark:border-white/15 dark:text-zinc-400"}`}
            >
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">Their note</p>
        <p className="mt-2 whitespace-pre-wrap rounded-xl bg-gray-50 p-3 text-sm leading-relaxed text-gray-700 dark:bg-white/[0.04] dark:text-zinc-300">{app.note.trim() || "No note."}</p>
      </div>

      <label className="block">
        <span className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
          Your notes
          <span className="font-normal normal-case tracking-normal">{saved === "saving" ? "Saving…" : saved === "saved" ? "Saved" : "Only you see these"}</span>
        </span>
        <textarea
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setSaved("idle");
          }}
          onBlur={saveNotes}
          maxLength={2000}
          rows={4}
          placeholder="Interview feedback, next steps…"
          className="mt-2 w-full resize-none rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-900 focus:outline-none dark:border-white/15 dark:bg-[#0f1113] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/50"
        />
      </label>
    </div>
  );
}

// ---- Company -------------------------------------------------------------------------------------------

function CompanyPanel({
  company,
  roles,
  apps,
  onEdit,
  onDelete,
}: {
  company: CompanyInfo;
  roles: PostedJob[];
  apps: AppEntry[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  const site = company.website.trim();
  return (
    <div className="flex flex-col gap-6">
      <section className={`${CARD} p-5 sm:p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Logo company={company} />
            <div className="min-w-0">
              <p className="truncate text-lg font-bold text-gray-900 dark:text-zinc-100">{company.name}</p>
              <p className="text-sm text-gray-500 dark:text-zinc-400">{company.location || "No location yet"}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href={`/companies/${slugifyCompany(company.name)}`} className={BTN}>
              Public page
            </Link>
            <button type="button" onClick={onEdit} className={BTN}>
              Edit profile
            </button>
          </div>
        </div>
        <dl className="mt-6 grid gap-4 border-t border-gray-100 pt-5 text-sm sm:grid-cols-2 dark:border-white/10">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">About</dt>
            <dd className="mt-1 whitespace-pre-wrap text-gray-700 dark:text-zinc-300">{company.description.trim() || "Not added yet."}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">Website</dt>
            <dd className="mt-1 truncate">
              {site ? (
                <a href={site.startsWith("http") ? site : `https://${site}`} target="_blank" rel="noopener noreferrer" className="text-gray-700 underline underline-offset-2 hover:text-gray-900 dark:text-zinc-300 dark:hover:text-white">
                  {site.replace(/^https?:\/\//, "")}
                </a>
              ) : (
                <span className="text-gray-700 dark:text-zinc-300">Not added yet.</span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-red-200 p-5 sm:p-6 dark:border-red-500/30">
        <h3 className="text-base font-semibold text-gray-900 dark:text-zinc-100">Delete company</h3>
        <p className="mt-1 text-sm text-gray-600 dark:text-zinc-400">
          Removes your company profile, your {roles.length} role{roles.length === 1 ? "" : "s"} and {apps.length} application{apps.length === 1 ? "" : "s"} from Reblet for good. Your account stays.
        </p>
        <button
          type="button"
          onClick={onDelete}
          className="mt-4 inline-flex h-9 cursor-pointer items-center rounded-full border border-red-300 px-4 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-500/10"
        >
          Delete company
        </button>
      </section>
    </div>
  );
}
