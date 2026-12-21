import type { Metadata } from "next";
import Link from "next/link";
import { getHiringReport, type PayStat, type Ranked } from "@/lib/hiring-report";
import { slugifyCompany } from "@/lib/utils";

const URL = "https://www.reblet.com/hiring-report";
const TITLE = "Who's Hiring Interns & New Grads: US & Canada Hiring Report";
const DESCRIPTION =
  "Live data from every open role on Reblet: which companies and cities are hiring the most interns and new grads, what internships pay per hour, and entry-level salaries in the US and Canada.";

export const metadata: Metadata = {
  title: `${TITLE} | Reblet`,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "article", url: URL, siteName: "Reblet" },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
  alternates: { canonical: URL },
};

const n = (x: number) => x.toLocaleString("en-US");
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "0%");
const money = (x: number, currency: "USD" | "CAD", hourly: boolean) =>
  `${currency === "CAD" ? "C$" : "$"}${hourly ? x.toFixed(2).replace(/\.00$/, "") : n(Math.round(x / 1000) * 1000)}`;

// A ranked list as thin horizontal bars: one hue, the value in text beside each bar, the name on the left.
function Bars({ rows, link }: { rows: Ranked[]; link?: (name: string) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ol className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <li key={r.name} className="grid grid-cols-[minmax(0,11rem)_1fr_auto] items-center gap-3 text-sm" title={`${r.name}: ${n(r.count)} open roles`}>
          <span className="truncate text-gray-700 dark:text-zinc-300">
            {link ? (
              <Link href={link(r.name)} className="hover:underline">
                {r.name}
              </Link>
            ) : (
              r.name
            )}
          </span>
          <span className="h-2 rounded-r-full bg-blue-600 dark:bg-blue-400" style={{ width: `${Math.max(2, (r.count / max) * 100)}%` }} aria-hidden="true" />
          <span className="tabular-nums text-gray-500 dark:text-zinc-400">{n(r.count)}</span>
        </li>
      ))}
    </ol>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl border border-gray-100 p-4 dark:border-white/10">
      <div className="text-xs font-medium text-gray-500 dark:text-zinc-400">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums text-gray-900 dark:text-zinc-100">{value}</div>
      {note && <div className="mt-0.5 text-xs text-gray-400 dark:text-zinc-500">{note}</div>}
    </div>
  );
}

function Pay({ label, stat, currency, hourly }: { label: string; stat: PayStat; currency: "USD" | "CAD"; hourly: boolean }) {
  if (!stat) return null;
  const unit = hourly ? "/hour" : "/year";
  return (
    <li>
      <strong className="text-gray-800 dark:text-zinc-200">
        {label}: {money(stat.median, currency, hourly)}
        {unit}
      </strong>{" "}
      median. The middle half earn {money(stat.low, currency, hourly)}–{money(stat.high, currency, hourly)}
      {unit}, from {n(stat.count)} listings that post pay.
    </li>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-zinc-100">{title}</h2>
      {children}
    </section>
  );
}

export default async function HiringReportPage() {
  const r = await getHiringReport();
  const asOf = new Date(r.asOf).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Toronto" });
  const company = (name: string) => `/companies/${slugifyCompany(name)}`;
  const levels: Ranked[] = [
    { name: "Internship & co-op", count: r.byLevel.Internship },
    { name: "Entry level", count: r.byLevel["Entry level"] },
    { name: "Mid level", count: r.byLevel["Mid level"] },
    { name: "Senior", count: r.byLevel.Senior },
    { name: "Manager & above", count: r.byLevel["Manager & above"] },
  ];
  const cite = `<a href="${URL}">Reblet hiring report</a>`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: TITLE,
    description: DESCRIPTION,
    url: URL,
    dateModified: r.asOf,
    creator: { "@type": "Organization", name: "Reblet", url: "https://www.reblet.com" },
    isAccessibleForFree: true,
    spatialCoverage: ["United States", "Canada"],
    variableMeasured: ["Open roles by company", "Open roles by city", "Internship hourly pay", "Entry-level annual salary", "Open roles by level"],
  };

  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="mx-auto flex max-w-3xl flex-col gap-12 px-6 py-14">
        <header className="flex flex-col gap-3">
          <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Reblet hiring report · updated {asOf}</p>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl dark:text-zinc-100">{TITLE}</h1>
          <p className="text-base leading-relaxed text-gray-600 dark:text-zinc-400">
            Live numbers from {n(r.openRoles)} open roles at {n(r.companies)} companies, read straight from their own career pages. This page
            updates every few hours as jobs open and close.
          </p>
        </header>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Open roles" value={n(r.openRoles)} />
          <Stat label="Companies hiring" value={n(r.companies)} />
          <Stat label="Posted this week" value={n(r.newThisWeek)} />
          <Stat label="Internships & co-ops" value={n(r.byLevel.Internship)} note={`${n(r.byLevel["Entry level"])} more entry level`} />
        </div>

        <Section title="What internships and entry-level jobs pay">
          <ul className="flex list-disc flex-col gap-2 pl-5 text-base leading-relaxed text-gray-600 dark:text-zinc-400">
            <Pay label="Internships in the US" stat={r.internPay.usd} currency="USD" hourly />
            <Pay label="Internships in Canada" stat={r.internPay.cad} currency="CAD" hourly />
            <Pay label="Entry-level jobs in the US" stat={r.entryPay.usd} currency="USD" hourly={false} />
            <Pay label="Entry-level jobs in Canada" stat={r.entryPay.cad} currency="CAD" hourly={false} />
          </ul>
          <p className="text-sm text-gray-500 dark:text-zinc-500">
            {pct(r.withPay, r.openRoles)} of all open roles post a pay range, mostly where the law requires it (California, Colorado, New
            York, Washington, British Columbia, Ontario and others).
          </p>
        </Section>

        <Section title="Companies hiring the most interns">
          <Bars rows={r.internCompanies} link={company} />
        </Section>

        <Section title="Companies hiring the most entry-level roles">
          <Bars rows={r.entryCompanies} link={company} />
        </Section>

        <Section title="Top cities for internships">
          <Bars rows={r.internCities} />
        </Section>

        <Section title="Top cities for all open roles">
          <Bars rows={r.allCities} />
          <p className="text-sm text-gray-500 dark:text-zinc-500">
            {n(r.byCountry.us)} roles are open to people in the US and {n(r.byCountry.canada)} in Canada; {pct(r.remote, r.openRoles)} can be
            done remotely.
          </p>
        </Section>

        <Section title="Open roles by level">
          <Bars rows={levels} />
        </Section>

        <Section title="Use this data">
          <p className="text-base leading-relaxed text-gray-600 dark:text-zinc-400">
            You&apos;re welcome to quote these numbers in articles, newsletters, class material or career-centre pages. Please credit and
            link the source:
          </p>
          <pre className="overflow-x-auto rounded-xl bg-gray-50 p-4 text-sm text-gray-800 dark:bg-white/5 dark:text-zinc-200">{cite}</pre>
        </Section>

        <Section title="How it's made">
          <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-gray-600 dark:text-zinc-400">
            <li>Reblet reads the public career pages of {n(r.companies)}+ companies several times a day and keeps every role, in every country. This report covers the US and Canada.</li>
            <li>A role leaves the count as soon as the company takes it down.</li>
            <li>
              Levels come from job titles: intern or co-op; manager, director or VP; senior, staff, principal or lead; new grad, junior or
              associate as entry level; everything else mid level.
            </li>
            <li>Pay uses the middle of each posted range. Hourly figures are shown for internships and yearly ones for entry-level roles.</li>
            <li>A role in several cities counts once in each city.</li>
          </ul>
          <p className="text-sm text-gray-500 dark:text-zinc-500">
            Looking for a role? <Link href="/jobs/internships" className="text-blue-600 hover:underline dark:text-blue-400">Browse internships</Link>{" "}
            or <Link href="/jobs/new-grad" className="text-blue-600 hover:underline dark:text-blue-400">new grad jobs</Link>.
          </p>
        </Section>
      </article>
    </main>
  );
}
