"use client";

import { prettyLocation } from "@/lib/place-names";
import { splitMulti, toggleMulti } from "@/lib/multi-filter";
import { useState, useRef, useEffect, useCallback, useTransition, useOptimistic, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import JobsSidebar, { FilterOptions } from "./JobsSidebar";
import JobsSignInWall from "./JobsSignInWall";
import { formatSalary } from "@/lib/utils";
import { ROLE_SUGGESTIONS } from "@/lib/job-roles";
import { clearedBetween, rememberChoices, rememberCleared } from "@/lib/jobs-start";
import AskField from "./AskField";
import EmailsListAd from "./EmailsListAd";
import LocationBox from "./LocationBox";

interface Job {
  slug: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  link: string;
  experienceType: string;
  createdAt: string;
  source: string;
  applyUrl: string;
  logo: string;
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

// "$60–$60 USD" reads as one figure.
const payLabel = (salary: string) => formatSalary(salary).replace(/(\$[\d,.]+)\s*[–-]\s*\1(?![\d,.])/, "$1");

const APPLY =
  "relative z-10 inline-flex h-9 shrink-0 items-center gap-1.5 border border-gray-900 bg-white px-4 text-[13px] font-semibold text-gray-900 transition-colors hover:bg-gray-900 hover:text-white dark:border-white/40 dark:bg-transparent dark:text-zinc-100 dark:hover:border-white dark:hover:bg-white dark:hover:text-black";

// One job in the list. The title is the link and covers the whole row; Apply sits above it.
function JobRow({ job, now, gate }: { job: Job; now: number | null; gate: (e: React.MouseEvent, job: Job) => void }) {
  const posted = now ? timeAgo(job.createdAt, now) : "";
  const pay = job.salary ? payLabel(job.salary) : "";
  const location = job.location ? prettyLocation(job.location) : "";
  // Posted on Reblet with no outside link: applied to here.
  const here = job.source === "company" && !job.applyUrl;
  const href = here ? `/jobs/${job.slug}/apply` : job.applyUrl || job.link;
  const time = <span className={posted === "Today" ? "font-semibold text-green-700 dark:text-green-400" : "text-gray-500 dark:text-zinc-500"}>{posted}</span>;

  const apply = href && (
    <a href={href} {...(!here && { target: "_blank", rel: "noopener noreferrer" })} onClick={(e) => gate(e, job)} aria-label={`Apply: ${job.title} at ${job.company}`} className={APPLY}>
      Apply
    </a>
  );

  return (
    <li className="group relative transition-colors hover:bg-gray-50 sm:-mx-4 sm:px-4 dark:hover:bg-white/[0.03]">
      <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-green-400 transition-transform duration-200 group-hover:scale-y-100 motion-reduce:transition-none" />
      <div className="flex gap-3.5 border-b border-gray-200 py-4 sm:items-center sm:gap-4 dark:border-white/10">
        {job.logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- logos come from many hosts
          <img src={job.logo} alt="" width={44} height={44} loading="lazy" className="h-11 w-11 shrink-0 border border-gray-200 bg-white object-contain p-1 dark:border-white/15" />
        ) : (
          <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center bg-gray-900 text-base font-bold text-white dark:bg-white dark:text-black">
            {job.company.charAt(0)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold leading-snug text-gray-900 sm:text-[17px] dark:text-zinc-100">
            {/* Not prefetched: loading every listed job ahead of a click would make the server build each of them.
                Opens in a new tab, so the list, its filters and scroll position are still there to come back to. */}
            <Link href={`/jobs/${job.slug}`} prefetch={false} target="_blank" className="underline-offset-4 outline-none after:absolute after:inset-0 group-hover:underline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-gray-900 dark:focus-visible:after:outline-white">
              {job.title}
            </Link>
          </h3>
          <p className="mt-1 line-clamp-2 text-sm leading-snug text-gray-600 dark:text-zinc-400">
            <span className="font-medium text-gray-900 dark:text-zinc-200">{job.company}</span>
            {location && <span> · {location}</span>}
            <span className="hidden text-gray-500 sm:inline dark:text-zinc-500"> · {job.experienceType}</span>
          </p>
          {/* Phones: pay, type and date on their own line, with Apply beside it. */}
          <div className="mt-2 flex items-end justify-between gap-3 sm:hidden">
            <p className="flex min-w-0 flex-wrap gap-x-3 text-sm">
              {pay && <span className="w-full font-semibold text-gray-900 dark:text-zinc-100">{pay}</span>}
              <span className="text-gray-500 dark:text-zinc-500">{job.experienceType}</span>
              {time}
            </p>
            {apply}
          </div>
        </div>
        <div className="hidden w-44 shrink-0 text-right text-sm sm:block">
          {pay && <p className="font-semibold leading-snug text-gray-900 dark:text-zinc-100">{pay}</p>}
          <p>{time}</p>
        </div>
        <div className="hidden w-20 shrink-0 text-right sm:block">{apply}</div>
      </div>
    </li>
  );
}

function PageLink({ href, children }: { href: string | null; children: React.ReactNode }) {
  const box = "flex h-11 items-center border px-5 text-sm font-semibold";
  if (!href) return <span className={`${box} border-gray-200 text-gray-300 dark:border-white/10 dark:text-zinc-600`}>{children}</span>;
  return (
    <Link href={href} className={`${box} border-gray-900 text-gray-900 transition-colors hover:bg-gray-900 hover:text-white dark:border-white/40 dark:text-zinc-100 dark:hover:bg-white dark:hover:text-black`}>
      {children}
    </Link>
  );
}

export default function JobsFilter({
  jobs,
  locations,
  experienceTypes,
  currentPage,
  totalPages,
  totalJobs,
  hasFilters,
  heading,
  startQs,
  askField = false,
  base,
  signedIn = true,
}: {
  jobs: Job[];
  locations: string[];
  experienceTypes: string[];
  currentPage: number;
  totalPages: number;
  totalJobs: number;
  hasFilters: boolean;
  // The page's title, above the search bar. Pages with their own title leave it out.
  heading?: React.ReactNode;
  // The filters the page opened with on its own, when the address names none.
  startQs?: string;
  // A first visit to /jobs: ask which field they're after.
  askField?: boolean;
  // A list page's own filters as /jobs knows them: choosing a filter there opens /jobs, which keeps these too.
  base?: string;
  // Signed out on /jobs, Apply asks you to sign in. Pages that don't pass it (the landing pages) let anyone apply.
  signedIn?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  // Anyone can browse; applying asks a signed-out visitor to sign in, naming the job they picked.
  const [signInFor, setSignInFor] = useState<Job | null>(null);
  const gate = (e: React.MouseEvent, job: Job) => {
    if (signedIn) return;
    e.preventDefault();
    setSignInFor(job);
  };
  // A filter tap shows at once: the chips follow the URL being loaded (optimistic) and the list dims with a bar
  // along the top, instead of nothing happening until the new jobs arrive.
  const realParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [shownQs, setShownQs] = useOptimistic(startQs ?? realParams.toString());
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
    for (const [k, v] of new URLSearchParams(base)) if (!params.has(k)) params.set(k, v);
    params.delete("page");
    params.delete("all");
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    rememberCleared(clearedBetween(searchParams, params));
    if (pathname === "/jobs") rememberChoices(params);
    const qs = params.toString();
    // Nothing chosen any more: ?all=1 keeps the page from starting over on its default filters.
    const url = qs ? `/jobs?${qs}` : "/jobs?all=1";
    startTransition(() => {
      setShownQs(url.split("?")[1] ?? "");
      if (replace) router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    });
  }, [searchParams, router, setShownQs, base, pathname]);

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

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the visitor's clock is only known in the browser
  useEffect(() => { setNow(Date.now()); }, []);

  const roles = splitMulti(selectedRoles);
  // A role brought over from its own page ("software-engineer") gets a button too, so it can be taken off.
  const pageRoles = roles.filter((q) => !ROLE_SUGGESTIONS.some((r) => r.q === q)).map((q) => ({ q, label: q.replace(/-/g, " ").replace(/\b[a-z]/g, (c) => c.toUpperCase()) }));
  // Each choice counts on its own. Roles have their own row, so the Filters button leaves them out.
  const activeCount = splitMulti(selectedLocation).length + splitMulti(selectedType).length + splitMulti(selectedLevel).length + [selectedCompany, remoteOnly, withPay, dateFilter].filter(Boolean).length;

  const clearAll = () => {
    rememberCleared(["date", "location"]);
    rememberChoices(new URLSearchParams());
    setSearchInput("");
    sentSearch.current = "";
    startTransition(() => {
      setShownQs("all=1");
      router.push("/jobs?all=1", { scroll: false });
    });
  };
  // An answer to "What are you looking for?": kept as their choices, then the page opens again on them (with the usual
  // fallback to a longer time and every country when that's too few), the chips showing them at once.
  const pickField = (query: string) => {
    rememberChoices(new URLSearchParams(query));
    startTransition(() => {
      setShownQs(query);
      router.refresh();
    });
  };
  const pageHref = (page: number) => {
    const p = new URLSearchParams(searchParams.toString());
    if (page === 1) p.delete("page");
    else p.set("page", String(page));
    const qs = p.toString();
    // The landing pages (remote, internships, a place) page through their own jobs.
    return qs ? `${pathname}?${qs}` : pathname === "/jobs" ? "/jobs?all=1" : pathname;
  };

  // Beside the count, so a filter the page opened with is plain to see on phones too, where the filters are folded away.
  // A list page's own place ("Jobs in Austin") shows in the location box, until the address names another.
  const shownHere = pathname !== "/jobs" && !selectedLocation && !remoteOnly ? new URLSearchParams(base) : null;
  const places = splitMulti(selectedLocation ?? shownHere?.get("location"));
  const scope = [places.length === 1 && `in ${places[0] === "United States" ? "the United States" : places[0]}`, dateFilter && `in the last ${dateFilter === 1 ? "24 hours" : `${dateFilter} days`}`].filter(Boolean).join(" ");

  const anyTime = new URLSearchParams(searchParams.toString());
  anyTime.delete("date");
  anyTime.delete("page");
  const anyTimeHref = anyTime.size ? `/jobs?${anyTime}` : "/jobs?all=1";

  const filters = {
    date: dateFilter,
    types: experienceTypes,
    type: selectedType,
    level: selectedLevel,
    locations,
    location: selectedLocation,
    remote: remoteOnly,
    withPay,
    update: updateFilters,
  };

  return (
    <div className="px-4 pb-12 pt-6 sm:px-6 sm:pt-8">
      {pending && (
        <div aria-hidden="true" className="fixed inset-x-0 top-[var(--header-h)] z-40 h-0.5 overflow-hidden bg-gray-200 dark:bg-white/10">
          <div className="h-full w-1/3 animate-[jobs-loading_0.9s_ease-in-out_infinite] bg-gray-900 dark:bg-white" />
        </div>
      )}

      {heading}

      {/* Phones: the location box goes under the search box, full width. */}
      <div className="flex flex-wrap sm:flex-nowrap">
        <div className="relative min-w-0 flex-1">
          <svg aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-zinc-500" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input
            type="search"
            enterKeyHint="search"
            placeholder="Title, skill or company"
            aria-label="Search jobs"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-12 sm:h-[52px] w-full border border-gray-900 bg-white pl-12 pr-12 text-base text-gray-900 placeholder-gray-500 outline-none focus:shadow-[inset_0_0_0_1px_#111827] dark:border-white/40 dark:bg-transparent dark:text-zinc-100 dark:placeholder-zinc-500 dark:focus:shadow-[inset_0_0_0_1px_#fff] [&::-webkit-search-cancel-button]:hidden"
          />
          {searchInput && (
            <button
              onClick={() => { setSearchInput(""); sentSearch.current = ""; updateFilters({ q: null }, { replace: true }); }}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center text-gray-500 hover:text-gray-900 dark:hover:text-zinc-100"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        <LocationBox countries={locations} chosen={places.filter((p) => !p.startsWith("^"))} remote={remoteOnly || shownHere?.get("remote") === "true"} onPick={updateFilters} />
        <button
          onClick={() => setFiltersOpen(!filtersOpen)}
          aria-expanded={filtersOpen}
          aria-controls="job-filters"
          className={`-ml-px flex h-12 sm:h-[52px] shrink-0 cursor-pointer items-center gap-2 border border-gray-900 px-4 text-sm font-semibold transition-colors lg:hidden dark:border-white/40 ${
            filtersOpen || activeCount > 0 ? "bg-gray-900 text-white dark:bg-white dark:text-black" : "bg-white text-gray-900 dark:bg-transparent dark:text-zinc-100"
          }`}
        >
          Filters{activeCount > 0 && ` (${activeCount})`}
        </button>
      </div>

      {filtersOpen && (
        <div id="job-filters" className="border border-t-0 border-gray-900 p-4 lg:hidden dark:border-white/40">
          <FilterOptions {...filters} />
          <div className="flex gap-2 pt-2">
            {activeCount > 0 && (
              <button onClick={clearAll} className="h-11 flex-1 cursor-pointer border border-gray-300 text-sm font-semibold text-gray-700 dark:border-white/15 dark:text-zinc-300">
                Clear all
              </button>
            )}
            <button onClick={() => setFiltersOpen(false)} className="h-11 flex-[2] cursor-pointer bg-gray-900 text-sm font-semibold text-white dark:bg-white dark:text-black">
              Show {totalJobs.toLocaleString("en-US")} {totalJobs === 1 ? "job" : "jobs"}
            </button>
          </div>
        </div>
      )}

      {/* Several roles can be chosen at once; a job matches any of them. The search box narrows them further. */}
      <div role="group" aria-label="Roles" className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {[...pageRoles, ...ROLE_SUGGESTIONS].map((r) => {
          const on = roles.includes(r.q);
          return (
            <button
              key={r.label}
              onClick={() => updateFilters({ roles: toggleMulti(selectedRoles, r.q) })}
              aria-pressed={on}
              className={`h-10 shrink-0 cursor-pointer whitespace-nowrap px-3.5 text-sm font-medium transition-colors lg:h-9 ${
                on
                  ? "bg-gray-900 text-white dark:bg-white dark:text-black"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-zinc-100"
              }`}
            >
              {r.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-start gap-10 lg:mt-8">
        <JobsSidebar {...filters} activeCount={activeCount} onReset={clearAll} />

        <div className={`min-w-0 flex-1 transition-opacity duration-150 ${pending ? "opacity-50" : ""}`} aria-busy={pending || undefined}>
          <div className="flex min-h-9 items-baseline justify-between gap-4 border-b-2 border-gray-900 pb-3 dark:border-white">
            <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100">
              {totalJobs.toLocaleString("en-US")} {totalJobs === 1 ? "job" : "jobs"}
              {scope && <span className="font-medium text-gray-500 dark:text-zinc-400"> {scope}</span>}
            </h2>
            {dateFilter ? (
              // A real link, so every older job can be reached from here by people and search engines alike.
              <Link href={anyTimeHref} prefetch={false} onClick={() => rememberCleared(["date"])} className="shrink-0 text-sm font-semibold text-gray-900 underline underline-offset-4 hover:text-gray-600 dark:text-zinc-100 dark:hover:text-zinc-300">
                Any time
              </Link>
            ) : totalPages > 1 && (
              <p className="text-sm text-gray-500 dark:text-zinc-500">
                Page {currentPage.toLocaleString("en-US")} of {totalPages.toLocaleString("en-US")}
              </p>
            )}
          </div>

          {jobs.length === 0 ? (
            <div className="border-b border-gray-200 py-16 text-center dark:border-white/10">
              <p className="text-lg font-semibold text-gray-900 dark:text-zinc-100">No jobs match</p>
              <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">{hasFilters ? "Remove a filter or try a different search." : "Check back soon."}</p>
              {hasFilters && (
                <button onClick={clearAll} className={`${APPLY} mt-5 cursor-pointer`}>
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <>
              <EmailsListAd />
              <ul>
                {jobs.map((job) => (
                  <JobRow key={job.slug} job={job} now={now} gate={gate} />
                ))}
              </ul>
            </>
          )}

          {totalPages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between pt-6">
              <PageLink href={currentPage > 1 ? pageHref(currentPage - 1) : null}>← Previous</PageLink>
              <span className="text-sm text-gray-500 dark:text-zinc-500">
                {currentPage.toLocaleString("en-US")} of {totalPages.toLocaleString("en-US")}
              </span>
              <PageLink href={currentPage < totalPages ? pageHref(currentPage + 1) : null}>Next →</PageLink>
            </nav>
          )}
        </div>
      </div>
      {askField && <AskField onPick={pickField} />}
      {signInFor && <JobsSignInWall job={{ title: signInFor.title, company: signInFor.company }} onClose={() => setSignInFor(null)} />}
    </div>
  );
}
