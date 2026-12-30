import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCompanyAbout, getCompanyJobs, getCompanyLogo, getCompanySummaries, getJustClosedCompanies, getPlaces, getTopCompanies, type ClosedCompany } from "@/lib/data";
import { formatSalary, slugifyCompany } from "@/lib/utils";
import { breadcrumbJsonLd, companySeo, jsonLdString } from "@/lib/job-seo";
import { listIntro, MIN_LIST_JOBS, payRange, ROLE_BY_SLUG, roleJobs } from "@/lib/job-lists";
import { companyFacts, companyQuestions, others, type CompanyJob } from "@/lib/company-facts";
import { placePath, rolePath } from "@/lib/list-links";
import { prettyLocation } from "@/lib/place-names";
import { companyPay } from "@/lib/salaries";
import { lockedPayJsonLd } from "@/lib/salary-text";
import CompanyJobs from "@/components/CompanyJobs";
import LinkGrid, { type GridLink } from "@/components/LinkGrid";
import { SignInForPay } from "@/components/Pay";
import { PayBars, PayHeadline } from "@/components/SalaryParts";

// The biggest companies have hundreds of jobs. The newest are listed here; the rest are a click away on /jobs.
const SHOWN = 100;

// Only the 100 companies with the most jobs are built with each deploy; the rest on their first visit, then cached.
// (Building all 1,400+ every deploy cost build time and a fresh save of every page.)
export async function generateStaticParams() {
  const companies = await getCompanySummaries();
  return [...companies]
    .sort((a, b) => b.count - a.count)
    .slice(0, 100)
    .map((c) => ({ slug: slugifyCompany(c.company) }));
}

// The company whose page this is, from the address: one with open jobs, or one whose last job closed recently.
async function companyFor(slug: string): Promise<{ name: string; closed?: ClosedCompany } | null> {
  const open = (await getCompanySummaries()).find((c) => slugifyCompany(c.company) === slug);
  if (open) return { name: open.company };
  const closed = (await getJustClosedCompanies()).find((c) => slugifyCompany(c.company) === slug);
  return closed ? { name: closed.company, closed } : null;
}

// Everything the page shows, worked out at most once a day for each company. The lists it reads refresh hourly for other
// pages; at that rate thousands of company pages would each be built and saved again on nearly every crawl, which Vercel
// bills for. A new job can take a day to show here; it is on /jobs, and on its own page, as soon as it's published.
async function companyPage(slug: string) {
  "use cache";
  cacheLife("days");
  const company = await companyFor(slug);
  if (!company) return null;
  const { name, closed } = company;
  const [open, logo, about] = await Promise.all([closed ? [] : (getCompanyJobs(name) as Promise<CompanyJob[]>), getCompanyLogo(name), getCompanyAbout(name)]);
  if (!closed && open.length === 0) return null;

  const { roles, country, places } = companyFacts(open);
  const role = roles[0]?.[0];
  // Hiring for the same kind of work in the same country, or failing that, anywhere.
  let similar = others(await getTopCompanies(role, country), name);
  if (similar.length < 3 && (role || country)) similar = others(await getTopCompanies(role), name);
  // Only places with a list worth opening.
  const listed = new Set((await getPlaces()).filter((p) => p.jobs >= MIN_LIST_JOBS).map((p) => p.slug));
  return { name, closed, open, logo, about, similar, places: places.filter((p) => listed.has(p.slug)) };
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const company = await companyPage(slug);
  if (!company) return { title: "Company Not Found | Reblet" };

  const { title, description } = company.closed
    ? { title: `${company.name} Careers: No Open Jobs Right Now`, description: `${company.name} has no open jobs listed right now. See what it hired for recently, and similar companies that are hiring today.` }
    : companySeo(company.name, company.open);
  const url = `https://www.reblet.com/companies/${slug}`;
  return { title: `${title} | Reblet`, description, openGraph: { title, description, type: "website", url, siteName: "Reblet" }, alternates: { canonical: url } };
}

const day = (date: string) => new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const companyLinks = (companies: { name: string; jobs: number }[]): GridLink[] => companies.map((c) => ({ href: `/companies/${slugifyCompany(c.name)}`, label: c.name, count: c.jobs }));

export default async function CompanyPage({ params }: Props) {
  const { slug } = await params;
  const company = await companyPage(slug);
  if (!company) notFound();
  const { name, closed, open, logo, about, similar, places } = company;
  const facts = companyFacts(open);
  const pay = companyPay(open);

  const intro = closed
    ? `${name} has no open jobs listed right now. The last one closed on ${day(closed.closedAt)}. New ones show up here when the company posts them.`
    : listIntro(open.length === 1 ? "role" : "roles", open.length, {
        companies: [],
        companyCount: 1,
        pay: payRange(open.map((j) => j.salary || ""), "USD"),
        remote: facts.remote,
        // Left out: a page saved for hours can't say what was posted "this week".
        newWeek: 0,
      }).replace(" from one company.", ` at ${name}.`);

  const cities = places.filter((p) => p.kind === "city");
  const roles = facts.roles.slice(0, 6).map(([r]) => ({ href: rolePath(r), label: `${roleJobs(ROLE_BY_SLUG.get(r)!)} at all companies` }));
  const nearby = (cities.length ? cities : places).slice(0, 6).map((p) => ({ href: placePath(p.slug), label: `Jobs in ${p.name}` }));
  const rows = open.slice(0, SHOWN).map((j) => ({
    slug: j.slug,
    title: j.title,
    location: j.location ? prettyLocation(j.location) : "",
    pay: j.salary ? formatSalary(j.salary) : "",
    type: j.experienceType ?? "",
    posted: j.createdAt ? day(j.createdAt) : "",
  }));
  const stats: [string, number][] = [
    [facts.total === 1 ? "Open job" : "Open jobs", facts.total],
    [facts.where.length === 1 ? "Place" : "Places", facts.where.length],
    ["Remote", facts.remote],
    ["Internships", facts.internships],
  ];

  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbJsonLd([["Companies", "/companies"], [name, `/companies/${slug}`]])) }} />
      {pay && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(lockedPayJsonLd({ name: `${name} Jobs & Careers`, path: `/companies/${slug}` })) }} />}
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8 lg:max-w-6xl">
        <nav aria-label="Breadcrumb" className="mb-5 flex gap-x-2 text-sm text-gray-500 dark:text-zinc-400">
          <Link href="/companies" prefetch={false} className="hover:text-gray-900 hover:underline dark:hover:text-zinc-100">Companies</Link>
          <span aria-hidden className="text-gray-300 dark:text-zinc-600">/</span>
        </nav>

        <header>
          <div className="flex items-center gap-4">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- logos come from many hosts
              <img src={logo} alt="" width={56} height={56} className="h-14 w-14 shrink-0 border border-gray-200 bg-white object-contain p-1.5 dark:border-white/15" />
            ) : (
              <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center bg-gray-900 text-xl font-bold text-white dark:bg-white dark:text-black">{name.charAt(0).toUpperCase()}</span>
            )}
            <h1 className="min-w-0 break-words text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-zinc-100">{name} Jobs &amp; Careers</h1>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-gray-600 sm:text-base dark:text-zinc-400">{intro}</p>
          {!closed && (
            <dl className="mt-6 grid grid-cols-2 border-l border-t border-gray-200 sm:grid-cols-4 dark:border-white/10">
              {stats.map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse border-b border-r border-gray-200 px-4 py-3 dark:border-white/10">
                  <dt className="text-sm text-gray-500 dark:text-zinc-400">{label}</dt>
                  <dd className="text-xl font-bold tabular-nums text-gray-900 dark:text-zinc-100">{value.toLocaleString("en-US")}</dd>
                </div>
              ))}
            </dl>
          )}
          {about && (
            <section className="mt-8 max-w-3xl">
              <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100">About {name}</h2>
              <blockquote className="mt-2 border-l-[3px] border-green-400 pl-4 text-sm leading-relaxed text-gray-700 sm:text-base dark:text-zinc-300">{about}</blockquote>
              <p className="mt-2 text-sm text-gray-500 dark:text-zinc-500">From the company&apos;s own job posts.</p>
            </section>
          )}
        </header>

        <section className="mt-10">
          <div className="flex min-h-9 items-baseline justify-between gap-4 border-b-2 border-gray-900 pb-3 dark:border-white">
            <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100">{closed ? "Recently closed" : `${open.length.toLocaleString("en-US")} open ${open.length === 1 ? "job" : "jobs"}`}</h2>
            {open.length > 1 && <p className="text-sm text-gray-500 dark:text-zinc-500">Newest first</p>}
          </div>
          {closed ? (
            <ul>
              {[...new Set(closed.titles)].map((title) => (
                <li key={title} className="border-b border-gray-200 py-4 text-base text-gray-500 dark:border-white/10 dark:text-zinc-500">{title}</li>
              ))}
            </ul>
          ) : (
            <CompanyJobs jobs={rows} />
          )}
          {open.length > SHOWN && (
            <Link href={`/jobs?company=${encodeURIComponent(name)}`} prefetch={false} className="mt-6 inline-flex h-11 items-center border border-gray-900 px-5 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-900 hover:text-white dark:border-white/40 dark:text-zinc-100 dark:hover:bg-white dark:hover:text-black">
              See all {open.length.toLocaleString("en-US")} jobs
            </Link>
          )}
        </section>

        {pay && (
          <section id="pay" className="mt-12 scroll-mt-24">
            <h2 className="border-b-2 border-gray-900 pb-3 text-base font-bold text-gray-900 dark:border-white dark:text-zinc-100">What {name} pays</h2>
            <PayHeadline group={pay} currency={pay.currency} hourly={false} note=" From its job posts, not reported by employees." />
            <SignInForPay className="mt-6" />
            {pay.roles.length > 0 && <div className="mt-4"><PayBars rows={pay.roles.slice(0, 10).map((r) => ({ ...r, href: `/salaries/${r.slug}` }))} currency={pay.currency} hourly={false} /></div>}
          </section>
        )}

        <div className="mt-12 flex flex-col gap-10">
          <LinkGrid title="Similar companies hiring now" links={companyLinks(similar)} more={{ href: "/companies", label: "All companies" }} />
          <LinkGrid title="More jobs like these" links={[...roles, ...nearby]} />
          {!closed && (
            <section>
              <h2 className="border-b-2 border-gray-900 pb-3 text-base font-bold text-gray-900 dark:border-white dark:text-zinc-100">Questions about working at {name}</h2>
              <dl>
                {companyQuestions(name, facts).map(({ q, a }) => (
                  <div key={q} className="border-b border-gray-200 py-4 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-8 dark:border-white/10">
                    <dt className="text-base font-semibold text-gray-900 dark:text-zinc-100">{q}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-gray-600 sm:text-base lg:mt-0 dark:text-zinc-400">{a}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
