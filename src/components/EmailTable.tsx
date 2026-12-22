"use client";

import { useEffect, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NO_FILTERS, inboxQuery, rememberInboxFilters, type InboxFilters, type InboxRow, type Option } from "@/lib/inbox-filters";
import { slugifyCompany } from "@/lib/utils";

const FOCUS = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";
const LINE = "border-gray-900/15 dark:border-white/20";
const CELL = "block px-3 lg:table-cell lg:px-5 lg:py-5 lg:align-top";

function Logo({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed)
    return (
      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center bg-gray-900 text-sm font-semibold text-white dark:bg-white dark:text-black">
        {name.trim().charAt(0).toUpperCase() || "?"}
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element -- logos come from many hosts
  return <img src={src} alt="" width={36} height={36} loading="lazy" onError={() => setFailed(true)} className={`h-9 w-9 shrink-0 border bg-white object-contain p-0.5 ${LINE}`} />;
}

function CopyButton({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <button
      type="button"
      aria-label={copied ? `Copied ${email}` : `Copy ${email}`}
      onClick={() => navigator.clipboard.writeText(email).then(() => setCopied(true), () => {})}
      className={`shrink-0 cursor-pointer border px-3 py-2 text-xs font-medium lg:px-2.5 lg:py-1 text-gray-700 transition-colors hover:bg-gray-900 hover:text-white dark:text-zinc-300 dark:hover:bg-white dark:hover:text-black ${LINE} ${FOCUS}`}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

const FIELD = "h-12 w-full md:h-14 min-w-0 bg-white text-base text-gray-900 outline-none focus-visible:shadow-[inset_0_0_0_2px_currentColor] dark:bg-black dark:text-white";

function Menu({ id, label, all, value, options, onPick }: { id: string; label: string; all: string; value: string; options: Option[]; onPick: (v: string) => void }) {
  return (
    <div className={`border-b border-r ${LINE}`}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <select id={id} value={value} onChange={(e) => onPick(e.target.value)} className={`cursor-pointer text-ellipsis px-2 md:px-3 ${FIELD}`}>
        <option value="">{all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.name} ({o.count})
          </option>
        ))}
      </select>
    </div>
  );
}

type Options = { fields: Option[]; countries: Option[]; industries: Option[] };

// The open jobs of one company, or how many more there are on its page.
function Jobs({ row: r, page }: { row: InboxRow; page: string }) {
  if (r.jobs.length === 0) return <span className="text-gray-500 dark:text-zinc-400">None right now</span>;
  return (
    <ul className="space-y-1.5">
      {r.jobs.map((j) => (
        <li key={j.slug}>
          <Link href={`/jobs/${j.slug}`} prefetch={false} className={`block truncate text-gray-900 underline decoration-gray-900/25 underline-offset-4 hover:decoration-current dark:text-white dark:decoration-white/30 ${FOCUS}`} title={j.title}>
            {j.title}
          </Link>
        </li>
      ))}
      {r.open > r.jobs.length && (
        <li>
          <Link href={page} prefetch={false} className={`text-sm text-gray-600 hover:underline dark:text-zinc-400 ${FOCUS}`}>
            {(r.open - r.jobs.length).toLocaleString("en-US")} more
          </Link>
        </li>
      )}
    </ul>
  );
}

// One company's row.
function Row({ row: r }: { row: InboxRow }) {
  // Long addresses break before the @, not in the middle of a word.
  const [name, domain] = r.email.split(/(?=@)/);
  const page = `/companies/${slugifyCompany(r.company)}`;
  return (
    <tr className={`block border-b py-3.5 last:border-b-0 lg:table-row lg:py-0 ${LINE}`}>
      <td className={CELL}>
        <span className="flex items-center justify-between gap-3 lg:items-start">
          <a href={`mailto:${r.email}`} className={`min-w-0 font-medium text-gray-900 [overflow-wrap:anywhere] hover:underline dark:text-white ${FOCUS}`}>{name}<wbr />{domain}</a>
          <CopyButton email={r.email} />
        </span>
        {r.kind !== "hiring" && <span className="mt-1 block text-xs text-gray-500 dark:text-zinc-400">{r.kind === "general" ? "General inbox" : "From the job post"}</span>}
      </td>
      <td className={`${CELL} mt-2 lg:mt-0`}>
        <Link href={page} prefetch={false} className={`flex min-w-0 items-center gap-3 lg:-mt-1.5 text-gray-900 hover:underline dark:text-white ${FOCUS}`}>
          <Logo src={r.logo} name={r.company} />
          <span className="min-w-0 leading-snug [overflow-wrap:anywhere]">
            {r.company}
            {/* On a phone the industry sits under the name instead of on a line of its own. */}
            <span className="block text-sm text-gray-600 lg:hidden dark:text-zinc-400">{r.industry}</span>
          </span>
        </Link>
      </td>
      <td className="hidden px-5 py-5 align-top text-gray-600 lg:table-cell dark:text-zinc-300">{r.industry}</td>
      <td className={`${CELL} mt-3 lg:mt-0`}>
        <Jobs row={r} page={page} />
      </td>
    </tr>
  );
}

// The table itself: email, company, industry, open jobs. On phones each row stacks into a block.
function EmailRows({ rows, loading }: { rows: InboxRow[]; loading: boolean }) {
  return (
    <table aria-busy={loading} className={`mt-3 block w-full border text-left text-[15px] transition-opacity lg:table lg:table-fixed ${loading ? "opacity-50" : ""} ${LINE}`}>
      <thead className="sr-only lg:not-sr-only lg:table-header-group">
        <tr className={`text-sm text-gray-600 lg:border-b dark:text-zinc-400 ${LINE}`}>
          <th scope="col" className="px-5 py-3 font-medium lg:w-[32%]">Email</th>
          <th scope="col" className="px-5 py-3 font-medium lg:w-[22%]">Company</th>
          <th scope="col" className="px-5 py-3 font-medium lg:w-[17%]">Industry</th>
          <th scope="col" className="px-5 py-3 font-medium">Open positions</th>
        </tr>
      </thead>
      <tbody className="block lg:table-row-group">
        {rows.map((r) => <Row key={r.email} row={r} />)}
      </tbody>
    </table>
  );
}

// Rows drawn at a time: hundreds at once make the page slow to open, most of all on a phone.
const ROWS = 50;

// The hiring emails with their menus. The menus change the address and the server sends the rows that fit; the search
// box looks through the rows already here.
export default function EmailTable({ rows, filters, options }: { rows: InboxRow[]; filters: InboxFilters; options: Options }) {
  const router = useRouter();
  const [loading, startLoading] = useTransition();
  // What was just picked shows at once, before its rows arrive.
  const [now, setNow] = useOptimistic(filters);
  const [words, setWords] = useState("");
  const [drawn, setDrawn] = useState(ROWS);
  const q = words.trim().toLowerCase();
  const shown = q ? rows.filter((r) => [r.email, r.company, ...r.jobs.map((j) => j.title)].some((t) => t.toLowerCase().includes(q))) : rows;

  function choose(change: Partial<InboxFilters>) {
    const next = { ...now, ...change };
    rememberInboxFilters(next);
    setDrawn(ROWS);
    startLoading(() => {
      setNow(next);
      router.replace(`/emails?${inboxQuery(next)}`, { scroll: false });
    });
  }

  return (
    <>
      <div className={`mt-5 grid grid-cols-2 border-l border-t md:mt-8 lg:grid-cols-4 ${LINE}`}>
        <Menu id="email-field" label="Kind of job" all="Any kind of job" value={now.field} options={options.fields} onPick={(field) => choose({ field })} />
        <Menu id="email-country" label="Country" all="Any country" value={now.country} options={options.countries} onPick={(country) => choose({ country })} />
        <Menu id="email-industry" label="Industry" all="Any industry" value={now.industry} options={options.industries} onPick={(industry) => choose({ industry })} />
        <label className={`flex min-h-12 cursor-pointer items-center gap-2 border-b border-r px-3 text-base leading-tight md:min-h-14 md:gap-3 md:px-4 text-gray-900 dark:text-white ${LINE}`}>
          <input type="checkbox" checked={now.intern} onChange={(e) => choose({ intern: e.target.checked })} className="h-5 w-5 cursor-pointer accent-gray-900 dark:accent-white" />
          <span>Internships<span className="max-md:hidden"> only</span></span>
        </label>
        <div className={`col-span-2 border-b border-r lg:col-span-4 ${LINE}`}>
          <label htmlFor="email-search" className="sr-only">Search these emails</label>
          <input id="email-search" type="search" value={words} onChange={(e) => { setWords(e.target.value); setDrawn(ROWS); }} placeholder="Company, job or email" autoComplete="off" className={`px-3 placeholder:text-gray-500 md:px-4 dark:placeholder:text-zinc-400 ${FIELD}`} />
        </div>
      </div>
      <p role="status" className="mt-3 text-sm text-gray-600 md:mt-4 dark:text-zinc-400">
        {shown.length === 1 ? "1 email" : `${shown.length} emails`}
      </p>

      {shown.length === 0 ? (
        <div className={`mt-3 border px-4 py-16 text-center text-gray-600 dark:text-zinc-400 ${LINE}`}>
          <p>{rows.length ? "No emails match that search." : "We don't have an email for that yet."}</p>
          <button type="button" onClick={() => { setWords(""); if (!rows.length) choose(NO_FILTERS); }} className={`mt-3 cursor-pointer font-medium text-gray-900 underline underline-offset-4 dark:text-white ${FOCUS}`}>
            {rows.length ? "Clear the search" : "Show all emails"}
          </button>
        </div>
      ) : (
        <>
          <EmailRows rows={shown.slice(0, drawn)} loading={loading} />
          {shown.length > drawn && (
            <button type="button" onClick={() => setDrawn(drawn + ROWS)} className={`mt-4 h-12 w-full cursor-pointer border text-base font-medium text-gray-900 transition-colors hover:bg-gray-900 hover:text-white dark:text-white dark:hover:bg-white dark:hover:text-black ${LINE} ${FOCUS}`}>
              Show {Math.min(ROWS, shown.length - drawn)} more
            </button>
          )}
        </>
      )}
    </>
  );
}
