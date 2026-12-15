"use client";

import { prettyLocation } from "@/lib/place-names";
import { splitMulti, toggleMulti } from "@/lib/multi-filter";
import { useState, useRef, useEffect, useCallback, useTransition, useOptimistic, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import JobsSidebar from "./JobsSidebar";
import JobsSignInWall from "./JobsSignInWall";
import { formatSalary } from "@/lib/utils";
import { JOB_LEVELS } from "@/lib/job-levels";

interface Job {
  slug: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  snippet: string;
  link: string;
  experienceType: string;
  createdAt: string;
  source: string;
  description: string;
  applyUrl: string;
  logo: string;
}

const DATE_OPTIONS = [
  { label: "Last 24 hours", days: 1 },
  { label: "Last 7 days", days: 7 },
  { label: "Last 14 days", days: 14 },
  { label: "Last 30 days", days: 30 },
];

function Dropdown({
  label,
  icon,
  value,
  options,
  onChange,
  multi = false,
}: {
  label: string;
  icon: React.ReactNode;
  value: string | null;
  options: string[];
  onChange: (v: string | null) => void;
  // Several options can be ticked; the menu stays open while choosing.
  multi?: boolean;
}) {
  const chosen = multi ? splitMulti(value) : value ? [value] : [];
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all cursor-pointer border ${
          value
            ? "bg-gray-900 dark:bg-white text-white dark:text-black border-gray-900"
            : "bg-white dark:bg-[#09090b] text-gray-600 dark:text-zinc-400 border-gray-200 dark:border-white/15 hover:border-gray-300 dark:hover:border-white/20 hover:bg-gray-50 dark:hover:bg-white/5"
        }`}
      >
        {icon}
        <span className="truncate flex-1 text-left">{chosen.length ? chosen.join(", ") : label}</span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform flex-shrink-0 ${open ? "rotate-180" : ""}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-2 w-56 bg-white dark:bg-[#09090b] border border-gray-200 dark:border-white/15 shadow-lg shadow-gray-100/50 z-50 py-1.5 max-h-64 overflow-y-auto">
          <button
            onClick={() => {
              onChange(null);
              setOpen(false);
            }}
            className={`w-full text-left px-4 py-2.5 text-sm transition-colors cursor-pointer ${
              !value
                ? "text-gray-900 dark:text-zinc-100 font-medium bg-gray-50 dark:bg-white/5"
                : "text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-800 dark:hover:text-zinc-200"
            }`}
          >
            All {label}s
          </button>
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => {
                onChange(multi ? toggleMulti(value, opt) : opt);
                if (!multi) setOpen(false);
              }}
              aria-pressed={multi ? chosen.includes(opt) : undefined}
              className={`w-full flex items-center justify-between gap-2 text-left px-4 py-2.5 text-sm transition-colors cursor-pointer ${
                chosen.includes(opt)
                  ? "text-gray-900 dark:text-zinc-100 font-medium bg-gray-50 dark:bg-white/5"
                  : "text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-800 dark:hover:text-zinc-200"
              }`}
            >
              <span className="truncate">{opt}</span>
              {multi && chosen.includes(opt) && <span aria-hidden>✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DateDropdown({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const selectedLabel = DATE_OPTIONS.find((o) => o.days === value)?.label;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all cursor-pointer border ${
          value
            ? "bg-gray-900 dark:bg-white text-white dark:text-black border-gray-900"
            : "bg-white dark:bg-[#09090b] text-gray-600 dark:text-zinc-400 border-gray-200 dark:border-white/15 hover:border-gray-300 dark:hover:border-white/20 hover:bg-gray-50 dark:hover:bg-white/5"
        }`}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        <span className="truncate flex-1 text-left">{selectedLabel || "Date Posted"}</span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform flex-shrink-0 ${open ? "rotate-180" : ""}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-2 w-56 bg-white dark:bg-[#09090b] border border-gray-200 dark:border-white/15 shadow-lg shadow-gray-100/50 z-50 py-1.5">
          <button
            onClick={() => {
              onChange(null);
              setOpen(false);
            }}
            className={`w-full text-left px-4 py-2.5 text-sm transition-colors cursor-pointer ${
              !value
                ? "text-gray-900 dark:text-zinc-100 font-medium bg-gray-50 dark:bg-white/5"
                : "text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-800 dark:hover:text-zinc-200"
            }`}
          >
            Any time
          </button>
          {DATE_OPTIONS.map((opt) => (
            <button
              key={opt.days}
              onClick={() => {
                onChange(opt.days);
                setOpen(false);
              }}
              className={`w-full text-left px-4 py-2.5 text-sm transition-colors cursor-pointer ${
                value === opt.days
                  ? "text-gray-900 dark:text-zinc-100 font-medium bg-gray-50 dark:bg-white/5"
                  : "text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-800 dark:hover:text-zinc-200"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function timeAgo(dateStr: string, currentTime: number): string {
  const now = new Date(currentTime);
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 14) return "1 week ago";
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 60) return "1 month ago";
  return `${Math.floor(diffDays / 30)} months ago`;
}

// Opens the company's own application page. Signed out, it asks you to sign in first (`gate`).
function ApplyButton({ link, gate }: { link: string; gate: (e: React.MouseEvent) => void }) {
  if (!link) return null;

  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      onClick={gate}
      className="inline-flex items-center gap-1.5 px-5 py-2   bg-white text-black text-xs font-semibold border-2 border-black shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] transition-all flex-shrink-0"
    >
      Apply
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12h14" />
        <path d="M12 5l7 7-7 7" />
      </svg>
    </a>
  );
}

function JobsFilterInner({
  jobs,
  locations,
  experienceTypes,
  currentPage,
  totalPages,
  totalJobs,
  hasFilters,
  signedIn,
}: {
  jobs: Job[];
  locations: string[];
  companies: string[];
  experienceTypes: string[];
  currentPage: number;
  totalPages: number;
  totalJobs: number;
  hasFilters: boolean;
  signedIn: boolean;
}) {
  const router = useRouter();
  // Anyone can browse; applying asks a signed-out visitor to sign in, naming the job they picked.
  const [signInFor, setSignInFor] = useState<Job | null>(null);
  const gate = (e: React.MouseEvent, job: Job) => {
    e.stopPropagation();
    if (signedIn) return;
    e.preventDefault();
    setSignInFor(job);
  };
  // A filter tap shows at once: the chips follow the URL being loaded (optimistic) and the list dims with a bar
  // along the top, instead of nothing happening until the new jobs arrive.
  const realParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [shownQs, setShownQs] = useOptimistic(realParams.toString());
  const searchParams = useMemo(() => new URLSearchParams(shownQs), [shownQs]);

  const selectedLocation = searchParams.get("location");
  const selectedCompany = searchParams.get("company");
  const selectedType = searchParams.get("type");
  const selectedLevel = searchParams.get("level");
  const remoteOnly = searchParams.get("remote") === "true";
  const withPay = searchParams.get("pay") === "1";
  const selectedRoles = searchParams.get("roles");
  const dateFilter = searchParams.get("date") ? parseInt(searchParams.get("date")!, 10) : null;
  const searchParam = searchParams.get("q") || "";
  const [searchInput, setSearchInput] = useState(searchParam);
  // The search last sent to the URL, so the box isn't reset to it when the URL catches up while you type.
  const sentSearch = useRef(searchParam);

  const updateFilters = useCallback((updates: Record<string, string | null>, { replace = false } = {}) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    params.delete("all");
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    const qs = params.toString();
    // Nothing chosen any more: ?all=1 keeps the page from starting over on its default filters.
    const url = qs ? `/jobs?${qs}` : "/jobs?all=1";
    startTransition(() => {
      setShownQs(url.split("?")[1] ?? "");
      if (replace) router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    });
  }, [searchParams, router, setShownQs]);

  useEffect(() => {
    if (searchInput === sentSearch.current) return;
    const timer = setTimeout(() => {
      sentSearch.current = searchInput;
      updateFilters({ q: searchInput || null }, { replace: true });
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, updateFilters]);

  // Follow the URL only when it changes from somewhere else, like the back button or a link.
  useEffect(() => {
    if (searchParam === sentSearch.current) return;
    sentSearch.current = searchParam;
    setSearchInput(searchParam);
  }, [searchParam]);

  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  useEffect(() => {
    function updateView() {
      setViewMode("grid");
    }
    updateView();
    window.addEventListener("resize", updateView);
    return () => window.removeEventListener("resize", updateView);
  }, []);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (filtersRef.current && !filtersRef.current.contains(e.target as Node)) setFiltersOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); }, []);

  // Each Level and Location choice counts on its own.
  const activeCount =
    splitMulti(selectedLocation).length + splitMulti(selectedType).length + splitMulti(selectedLevel).length + splitMulti(selectedRoles).length + [selectedCompany, remoteOnly, withPay, dateFilter].filter(Boolean).length;

  const searchBox = (
    <div className="relative flex-1">
      <svg
        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-500 pointer-events-none"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="M21 21l-4.35-4.35" />
      </svg>
      <input
        placeholder="Job title, keyword, or company"
        aria-label="Search jobs"
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        type="search"
        enterKeyHint="search"
        className="w-full h-[50px] pl-12 pr-10 [&::-webkit-search-cancel-button]:hidden border border-gray-200 dark:border-white/15 text-sm text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 dark:focus:ring-white/10 transition-all bg-white dark:bg-[#09090b]"
      />
      {searchInput && (
        <button
          onClick={() => { setSearchInput(""); sentSearch.current = ""; updateFilters({ q: null }, { replace: true }); }}
          aria-label="Clear search"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center text-gray-400 dark:text-zinc-500 hover:text-gray-600 dark:hover:text-zinc-400 cursor-pointer"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6L6 18" />
            <path d="M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );

  // The filters: in the left column on wide screens, in the Filters menu on phones.
  const filterControls = (
    <>
      <DateDropdown value={dateFilter} onChange={(v) => updateFilters({ date: v ? String(v) : null })} />

      <Dropdown
        label="Location"
        icon={
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
        }
        value={selectedLocation}
        options={locations}
        onChange={(v) => updateFilters({ location: v })}
        multi
      />

      <Dropdown
        label="Level"
        icon={
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
            <path d="M4 20h4v-6H4zM10 20h4V9h-4zM16 20h4V4h-4z" />
          </svg>
        }
        value={selectedLevel}
        options={[...JOB_LEVELS]}
        onChange={(v) => updateFilters({ level: v })}
        multi
      />

      <Dropdown
        label="Job type"
        icon={
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
            <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
            <path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" />
          </svg>
        }
        value={selectedType}
        options={experienceTypes}
        onChange={(v) => updateFilters({ type: v })}
        multi
      />

      <button
        onClick={() => updateFilters({ remote: remoteOnly ? null : "true" })}
        className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all cursor-pointer border whitespace-nowrap ${
          remoteOnly
            ? "bg-gray-900 dark:bg-white text-white dark:text-black border-gray-900"
            : "bg-white dark:bg-[#09090b] text-gray-600 dark:text-zinc-400 border-gray-200 dark:border-white/15 hover:border-gray-300 dark:hover:border-white/20 hover:bg-gray-50 dark:hover:bg-white/5"
        }`}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0">
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
        Remote
      </button>

      <button
        onClick={() => updateFilters({ pay: withPay ? null : "1" })}
        aria-pressed={withPay}
        className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all cursor-pointer border whitespace-nowrap ${
          withPay
            ? "bg-gray-900 dark:bg-white text-white dark:text-black border-gray-900"
            : "bg-white dark:bg-[#09090b] text-gray-600 dark:text-zinc-400 border-gray-200 dark:border-white/15 hover:border-gray-300 dark:hover:border-white/20 hover:bg-gray-50 dark:hover:bg-white/5"
        }`}
      >
        Salary listed
      </button>

      {hasFilters && (
        <button
          onClick={() => {
            setSearchInput("");
            router.push("/jobs?all=1");
          }}
          className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50 transition-all cursor-pointer border border-red-200"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6L6 18" />
            <path d="M6 6l12 12" />
          </svg>
          Reset filters
        </button>
      )}
    </>
  );

  return (
    <div className="lg:flex lg:items-start lg:gap-6 lg:px-6 lg:py-5">
      <JobsSidebar
        search={searchInput}
        onSearch={setSearchInput}
        totalJobs={totalJobs}
        activeCount={activeCount}
        onReset={() => {
          setSearchInput("");
          sentSearch.current = "";
          router.push("/jobs?all=1");
        }}
        date={dateFilter}
        types={experienceTypes}
        type={selectedType}
        level={selectedLevel}
        locations={locations}
        location={selectedLocation}
        remote={remoteOnly}
        withPay={withPay}
        roles={selectedRoles}
        update={updateFilters}
      />

      {pending && (
        <div aria-hidden="true" className="fixed inset-x-0 top-[var(--header-h)] z-40 h-0.5 overflow-hidden bg-gray-200 dark:bg-white/10">
          <div className="h-full w-1/3 animate-[jobs-loading_0.9s_ease-in-out_infinite] bg-gray-900 dark:bg-white" />
        </div>
      )}
      <div className={`min-w-0 flex-1 flex flex-col transition-opacity duration-150 ${pending ? "opacity-50" : ""}`} aria-busy={pending || undefined}>
        <div className="border-b border-gray-100 dark:border-white/10 lg:hidden">
          <div className="px-4 py-3 sm:px-6 sm:py-4">
            <div className="flex items-center gap-2">
              {searchBox}

              <div ref={filtersRef} className="relative">
                <button
                  onClick={() => setFiltersOpen(!filtersOpen)}
                  aria-label="Filters"
                  aria-expanded={filtersOpen}
                  className={`press flex h-[50px] items-center justify-center gap-2 px-4 text-sm font-medium transition-all cursor-pointer border whitespace-nowrap ${
                    activeCount > 0
                      ? "bg-gray-900 dark:bg-white text-white dark:text-black border-gray-900"
                      : "bg-white dark:bg-[#09090b] text-gray-600 dark:text-zinc-400 border-gray-200 dark:border-white/15 hover:border-gray-300 dark:hover:border-white/20 hover:bg-gray-50 dark:hover:bg-white/5"
                  }`}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="4" y1="6" x2="20" y2="6" />
                    <line x1="8" y1="12" x2="16" y2="12" />
                    <line x1="11" y1="18" x2="13" y2="18" />
                  </svg>
                  <span className="hidden sm:inline">Filters</span>
                  {activeCount > 0 && (
                    <span className="flex items-center justify-center w-5 h-5 bg-white dark:bg-[#09090b] text-gray-900 dark:text-zinc-100 text-xs font-bold">
                      {activeCount}
                    </span>
                  )}
                </button>

                {filtersOpen && (
                  <div className="animate-fade-in absolute top-full right-0 mt-2 w-72 max-w-[calc(100vw-32px)] bg-white dark:bg-[#09090b] border border-gray-200 dark:border-white/15 shadow-lg shadow-gray-100/50 z-50 p-4 flex flex-col gap-3">
                    {filterControls}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 px-4 py-4 sm:px-6 sm:py-5 lg:px-0 lg:pt-0 flex flex-col gap-5 sm:gap-8">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500 dark:text-zinc-400">
              <span className="font-semibold text-gray-900 dark:text-zinc-100">{totalJobs}</span>{" "}
              {hasFilters ? (totalJobs === 1 ? "match" : "matches") : (totalJobs === 1 ? "job" : "jobs available")}
              {totalPages > 1 && ` · page ${currentPage} of ${totalPages}`}
            </p>
          </div>

          {jobs.length === 0 && hasFilters ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 bg-gray-50 dark:bg-white/5 flex items-center justify-center mb-5">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
              </div>
              <p className="text-lg font-semibold text-gray-800 dark:text-zinc-200 mb-1">
                No matching jobs
              </p>
              <p className="text-sm text-gray-500 dark:text-zinc-400 mb-5 max-w-xs">
                Try removing some filters or searching for something else
              </p>
              <button
                onClick={() => {
                  setSearchInput("");
                  router.push("/jobs?all=1");
                }}
                className="text-sm font-medium text-gray-900 dark:text-zinc-100 underline underline-offset-4 hover:text-gray-600 dark:hover:text-zinc-400 transition-colors cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <>
            {viewMode === "grid" ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2 sm:gap-3">
              {jobs.map((job) => (
                <div
                  key={job.slug}
                  className="relative bg-gray-50 dark:bg-white/[0.015] overflow-hidden"
                >
                  <div
                    onClick={() => router.push(`/jobs/${job.slug}`)}
                    onKeyDown={(e) => e.key === "Enter" && router.push(`/jobs/${job.slug}`)}
                    tabIndex={0}
                    role="link"
                    className={`group block p-3 sm:p-5 h-full transition-all cursor-pointer hover:border-gray-200 dark:hover:border-white/15 hover:shadow-md hover:shadow-gray-100/50`}
                  >
                    <div className="flex flex-col gap-3 h-full">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2">
                          {job.logo ? (
                            <img
                              src={job.logo}
                              alt=""
                              className="w-7 h-7 object-contain bg-white dark:bg-[#09090b] p-0.5 border border-gray-200 dark:border-white/15 flex-shrink-0"
                            />
                          ) : (
                            <span className="w-7 h-7 bg-gray-900 dark:bg-white flex items-center justify-center text-white dark:text-black font-bold text-xs flex-shrink-0" aria-hidden="true">
                              {job.company.charAt(0)}
                            </span>
                          )}
                          <span className="text-sm text-gray-500 dark:text-zinc-400 font-medium truncate">{job.company}</span>
                        </span>
                      </div>
                      <h3 className="text-[15px] font-semibold text-gray-900 dark:text-zinc-100 group-hover:text-gray-700 dark:group-hover:text-zinc-300 transition-colors line-clamp-2 leading-snug">
                        {job.title}
                      </h3>
                      <div className="flex flex-col gap-1.5 mt-auto">
                        <span className="flex items-center gap-1 text-xs text-gray-400 dark:text-zinc-500">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          <span className="truncate">{prettyLocation(job.location)}</span>
                        </span>
                        {job.salary && (
                          <span className="text-sm font-semibold text-gray-900 dark:text-zinc-100">{formatSalary(job.salary)}</span>
                        )}
                        <div className="flex items-center justify-between pt-2 mt-1 border-t border-gray-200 dark:border-white/10">
                          <p className="text-xs text-gray-400 dark:text-zinc-500">
                            {now ? timeAgo(job.createdAt, now) : ""}
                          </p>
                          <ApplyButton link={job.link} gate={(e) => gate(e, job)} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            ) : (
            <div className="flex flex-col gap-2.5">
              {jobs.map((job) =>
                job.source === "company" ? (
                  <div
                    key={job.slug}
                    className="relative bg-gray-50 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow hover:shadow-md hover:shadow-gray-100/60 dark:bg-white/[0.015] dark:shadow-none overflow-hidden"
                  >
                    <div
                      onClick={() => router.push(`/jobs/${job.slug}`)}
                      onKeyDown={(e) => e.key === "Enter" && router.push(`/jobs/${job.slug}`)}
                      tabIndex={0}
                      role="link"
                      className={`group block transition-all cursor-pointer hover:border-gray-200 dark:hover:border-white/15`}
                    >
                      <div className="p-4 sm:p-5 flex flex-col gap-3">
                        <div className="flex items-center gap-3">
                          {job.logo ? (
                            <img
                              src={job.logo}
                              alt={job.company}
                              className="w-10 h-10 object-contain bg-white dark:bg-[#09090b] p-0.5 border border-gray-200 dark:border-white/15 flex-shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 bg-gray-900 dark:bg-white flex items-center justify-center text-white dark:text-black font-bold text-sm flex-shrink-0">
                              {job.company.charAt(0)}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium text-gray-600 dark:text-zinc-400">{job.company}</span>
                            <div className="flex items-center gap-2 flex-wrap">
                              {job.location && (
                                <span className="flex items-center gap-1 text-xs text-gray-400 dark:text-zinc-500">
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
                                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                                    <circle cx="12" cy="10" r="3" />
                                  </svg>
                                  {prettyLocation(job.location)}
                                </span>
                              )}
                              {job.salary && (
                                <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300">{formatSalary(job.salary)}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100 group-hover:text-gray-700 dark:group-hover:text-zinc-300 transition-colors">
                          {job.title}
                        </h3>

                        {job.description && (
                          <p className="text-sm text-gray-600 dark:text-zinc-400 leading-relaxed line-clamp-3 break-words overflow-hidden">
                            {job.description}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-3 pt-1">
                          <p className="text-xs text-gray-400 dark:text-zinc-500">
                            {now ? timeAgo(job.createdAt, now) : ""}
                          </p>
                          {job.applyUrl ? (
                            <a
                              href={job.applyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => gate(e, job)}
                              className="inline-flex items-center gap-1.5 px-5 py-2 bg-white text-black text-xs font-semibold border-2 border-black shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] transition-all flex-shrink-0"
                            >
                              Apply
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M7 17L17 7" /><path d="M7 7h10v10" />
                              </svg>
                            </a>
                          ) : (
                            <span
                              onClick={(e) => { gate(e, job); if (!e.defaultPrevented) router.push(`/jobs/${job.slug}/apply`); }}
                              className="inline-flex items-center gap-1.5 px-5 py-2 bg-white text-black text-xs font-semibold border-2 border-black shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] transition-all flex-shrink-0 cursor-pointer"
                            >
                              Apply on Reblet
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    key={job.slug}
                    className="relative bg-gray-50 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow hover:shadow-md hover:shadow-gray-100/60 dark:bg-white/[0.015] dark:shadow-none overflow-hidden"
                  >
                    <div
                      onClick={() => router.push(`/jobs/${job.slug}`)}
                      onKeyDown={(e) => e.key === "Enter" && router.push(`/jobs/${job.slug}`)}
                      tabIndex={0}
                      role="link"
                      className={`group block p-4 sm:p-5 transition-all cursor-pointer hover:border-gray-200 dark:hover:border-white/15 hover:shadow-md hover:shadow-gray-100/50`}
                    >
                      {/* Phones stack the card and put the time and Apply in a row along the bottom, so the title and
                          location get the full width; wider screens keep Apply on the right. */}
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                        <div className="flex-1 min-w-0">
                          <span className="mb-2 flex min-w-0 items-center gap-2">
                            {job.logo ? (
                              <img
                                src={job.logo}
                                alt=""
                                className="w-7 h-7 object-contain bg-white dark:bg-[#09090b] p-0.5 border border-gray-200 dark:border-white/15 flex-shrink-0"
                              />
                            ) : (
                              <span className="w-7 h-7 bg-gray-900 dark:bg-white flex items-center justify-center text-white dark:text-black font-bold text-xs flex-shrink-0" aria-hidden="true">
                                {job.company.charAt(0)}
                              </span>
                            )}
                            <span className="text-sm text-gray-500 dark:text-zinc-400 font-medium truncate">{job.company}</span>
                          </span>
                          <h3 className="text-[15px] font-semibold leading-snug text-gray-900 dark:text-zinc-100 group-hover:text-gray-700 dark:group-hover:text-zinc-300 transition-colors">
                            {job.title}
                          </h3>
                          <div className="flex items-center gap-x-2 gap-y-1 mt-1.5 flex-wrap">
                            <span className="flex min-w-0 items-start gap-1 text-sm text-gray-500 dark:text-zinc-400">
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-[0.3em] flex-shrink-0">
                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                                <circle cx="12" cy="10" r="3" />
                              </svg>
                              {prettyLocation(job.location)}
                            </span>
                            {job.location?.toLowerCase().includes("remote") && (
                              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 dark:text-emerald-400 dark:bg-emerald-500/15">
                                Remote
                              </span>
                            )}
                            {job.salary && (
                              <span className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
                                {formatSalary(job.salary)}
                              </span>
                            )}
                          </div>
                          <p className="hidden text-xs text-gray-400 dark:text-zinc-500 mt-1.5 sm:block">
                            {now ? timeAgo(job.createdAt, now) : ""}
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3 dark:border-white/10 sm:contents">
                          <p className="text-xs text-gray-400 dark:text-zinc-500 sm:hidden">
                            {now ? timeAgo(job.createdAt, now) : ""}
                          </p>
                          <ApplyButton link={job.link} gate={(e) => gate(e, job)} />
                        </div>
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4 pb-2">
                {currentPage > 1 ? (
                  <Link
                    href={(() => { const p = new URLSearchParams(searchParams.toString()); if (currentPage === 2) p.delete("page"); else p.set("page", String(currentPage - 1)); const qs = p.toString(); return qs ? `/jobs?${qs}` : "/jobs"; })()}
                    scroll={true}
                    className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border border-gray-200 dark:border-white/15 bg-white dark:bg-[#09090b] hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                    Previous
                  </Link>
                ) : (
                  <span className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border border-gray-200 dark:border-white/15 bg-white dark:bg-[#09090b] opacity-40">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                    Previous
                  </span>
                )}
                <span className="text-sm text-gray-500 dark:text-zinc-400 px-3">
                  Page <span className="font-semibold text-gray-900 dark:text-zinc-100">{currentPage}</span> of {totalPages}
                </span>
                {currentPage < totalPages ? (
                  <Link
                    href={(() => { const p = new URLSearchParams(searchParams.toString()); p.set("page", String(currentPage + 1)); return `/jobs?${p.toString()}`; })()}
                    scroll={true}
                    className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border border-gray-200 dark:border-white/15 bg-white dark:bg-[#09090b] hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                  >
                    Next
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </Link>
                ) : (
                  <span className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border border-gray-200 dark:border-white/15 bg-white dark:bg-[#09090b] opacity-40">
                    Next
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </span>
                )}
              </div>
            )}
            </>
          )}
        </div>
      </div>
      {signInFor && <JobsSignInWall job={{ title: signInFor.title, company: signInFor.company }} onClose={() => setSignInFor(null)} />}
    </div>
  );
}

export default function JobsFilter({
  jobs,
  locations,
  companies,
  experienceTypes,
  currentPage,
  totalPages,
  totalJobs,
  hasFilters,
  signedIn = true,
}: {
  jobs: Job[];
  locations: string[];
  companies: string[];
  experienceTypes: string[];
  currentPage: number;
  totalPages: number;
  totalJobs: number;
  hasFilters: boolean;
  // Signed out on /jobs, Apply asks you to sign in. Pages that don't pass it (the landing pages) let anyone apply.
  signedIn?: boolean;
}) {
  return (
    <JobsFilterInner
      jobs={jobs}
      locations={locations}
      companies={companies}
      experienceTypes={experienceTypes}
      currentPage={currentPage}
      totalPages={totalPages}
      totalJobs={totalJobs}
      hasFilters={hasFilters}
      signedIn={signedIn}
    />
  );
}
