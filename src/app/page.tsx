import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import HomeBackground from "@/components/HomeBackground";
import LogoSquare from "@/components/LogoSquare";
import NewRoleToast from "@/components/NewRoleToast";
import SpotlightName from "@/components/SpotlightName";
import { flagSrc } from "@/lib/countries";
import { getHomeData, type HomeJob } from "@/lib/home";
import { jsonLdString } from "@/lib/job-seo";
import { CELL, HEADLINE, display } from "@/lib/landing-style";

const title = "Reblet: Find Jobs and Internships Straight From the Companies Hiring";
const description = "Search open jobs, internships and new grad roles in every country, read from companies' own career pages every day. Free to browse, no account needed.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", url: "https://www.reblet.com/", siteName: "Reblet" },
  alternates: { canonical: "https://www.reblet.com/" },
};

const SITE_JSON_LD = [
  { "@context": "https://schema.org", "@type": "WebSite", name: "Reblet", alternateName: "reblet.com", url: "https://www.reblet.com/" },
  { "@context": "https://schema.org", "@type": "Organization", name: "Reblet", url: "https://www.reblet.com/", logo: "https://www.reblet.com/favicon.png" },
];

const FACTS = [
  ["From the company itself", "Every listing comes from a company's own career page, or was posted here by the company. When they close the job, we take it down."],
  ["New means new", "We only add jobs posted in the last 7 days, and look for more every day. Pay is shown whenever the company gives it."],
  ["You apply to the company", "Apply opens the company's own application. Browsing needs no account; applying takes a free sign-in."],
];

const n = (x: number) => x.toLocaleString("en-US");
const H2 = `${display.className} text-balance text-center text-3xl font-semibold tracking-[-0.04em] text-gray-900 sm:text-5xl dark:text-white`;
const SECTION = "mx-auto px-4 py-20 sm:px-6 sm:py-32";
const BUTTON = "press inline-flex h-12 shrink-0 items-center justify-center bg-gray-900 px-7 text-base font-semibold text-white transition-colors hover:bg-gray-700 dark:bg-white dark:text-black dark:hover:bg-zinc-200";
const QUIET = "text-gray-700 underline-offset-4 transition-colors hover:text-gray-900 hover:underline dark:text-zinc-300 dark:hover:text-white";
// On a phone each part of the first screen's box has a frame of its own.
const PHONE_FRAME = "ring-gray-900/15 max-md:ring-1 dark:ring-white/20";
const LINE = "border-gray-900/10 dark:border-white/10";

// The first screen is drawn on the logo square's grid: sharp corners, thin lines, black and white.
export default async function Home() {
  const { stats, topLogos, popular, newest, roles, countries, countryCount } = await getHomeData();

  return (
    <>
      <main className="relative isolate min-h-screen overflow-x-clip bg-white dark:bg-black">
        <HomeBackground />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(SITE_JSON_LD) }} />

        {/* The first screen, all of it. */}
        <section className="flex min-h-[calc(100svh-var(--header-h))] flex-col">
          <div className="mx-auto grid w-full max-w-lg flex-1 grid-cols-[2fr_1fr] content-center gap-x-px gap-y-3 px-4 py-6 sm:px-6 md:max-w-6xl md:gap-x-8 md:gap-y-10 md:py-14 md:grid-cols-[minmax(0,1fr)_320px] lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-x-14">
            {/* On a wide screen this is exactly as tall as the square, and its two bottom rows meet the square's. On a phone
                it dissolves: the headline and search run across, with a smaller square and the counts side by side below. */}
            <div className="contents min-w-0 flex-col justify-between gap-y-10 md:flex xl:gap-y-0">
              <div className="max-md:col-span-2">
                <h1 className={`${HEADLINE} animate-rise`}>
                  <span className="sr-only">Jobs straight from the source</span>
                  <span aria-hidden>
                    Jobs straight <br />
                    from <SpotlightName first="the source" />
                  </span>
                </h1>
                <p className="animate-rise mt-2 text-[16px] leading-6 text-gray-600 md:mt-4 md:text-lg md:leading-relaxed dark:text-zinc-300" style={{ animationDelay: "80ms" }}>
                  {n(stats.roles)} open jobs at {n(stats.companies)} companies in {n(countryCount)} countries<span className="max-md:hidden">, read from their own career pages.</span>
                </p>
              </div>

              <div className="animate-rise contents ring-gray-900/15 md:block md:ring-1 dark:ring-white/20" style={{ animationDelay: "160ms" }}>
                <Form action="/jobs" className={`flex h-[60px] max-md:col-span-2 md:h-[80px] ${PHONE_FRAME} ${CELL}`}>
                  <label htmlFor="home-search" className="sr-only">Search jobs</label>
                  <input
                    id="home-search"
                    name="q"
                    type="search"
                    placeholder="Title, skill or company"
                    autoComplete="off"
                    enterKeyHint="search"
                    className="h-full min-w-0 flex-1 bg-transparent px-4 text-lg md:px-5 text-gray-900 outline-none placeholder:text-gray-500 focus-visible:shadow-[inset_0_0_0_2px_currentColor] dark:text-white dark:placeholder:text-zinc-400"
                  />
                  <button
                    type="submit"
                    className="w-24 shrink-0 cursor-pointer bg-gray-900 text-lg font-semibold text-white transition-colors hover:bg-gray-700 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white md:w-1/3 xl:w-1/5 dark:bg-white dark:text-black dark:hover:bg-zinc-300 dark:focus-visible:outline-black"
                  >
                    Search
                  </button>
                </Form>
                <ul className={`grid grid-rows-4 max-md:order-last md:grid-cols-3 md:grid-rows-none xl:grid-cols-5 ${PHONE_FRAME}`} aria-label="Popular searches">
                  {[...popular, { label: "All jobs", href: "/jobs", count: stats.roles }].map((p, i) => (
                    // Four fit beside the square on a phone, six in two rows on a tablet, five in one row on a wide screen.
                    <li key={p.href} className={`last:xl:hidden ${i === 3 || i === 4 ? "max-md:hidden" : ""} ${CELL}`}>
                      <Link
                        href={p.href}
                        prefetch={false}
                        className="flex h-full flex-col justify-center px-3 md:px-5 text-gray-900 outline-none transition-colors hover:bg-gray-900 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current md:h-[80px] dark:text-white dark:hover:bg-white dark:hover:text-black"
                      >
                        <span className="text-[14px] leading-tight opacity-70 md:text-base">{p.label}</span>
                        <span className={`${display.className} text-[19px] font-semibold leading-tight md:text-2xl tracking-tight tabular-nums`}>{n(p.count ?? 0)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <LogoSquare logos={topLogos} className="self-center md:max-w-[400px] md:justify-self-center" style={{ animationDelay: "200ms" }} />
          </div>

          {stats.logos.length >= 8 && (
            <div className="group overflow-hidden pb-8 [mask-image:linear-gradient(to_right,transparent,#000_20%,#000_80%,transparent)]">
              <h2 className="sr-only">Companies with open jobs</h2>
              <ul className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
                {[...stats.logos, ...stats.logos].map((c, i) => (
                  <li key={`${c.name}-${i}`} aria-hidden={i >= stats.logos.length} className="mr-12 shrink-0 whitespace-nowrap text-lg font-semibold text-gray-500 dark:text-zinc-400">
                    {c.name}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {newest.length > 0 && (
          <section className={`${SECTION} max-w-4xl`}>
            <h2 className={H2}>Just added</h2>
            <ul className={`mt-10 border-t sm:mt-14 ${LINE}`}>{newest.map((job) => <NewestJob key={job.slug} job={job} />)}</ul>
            <p className="mt-10 text-center">
              <Link href="/jobs" className={BUTTON}>See all jobs</Link>
            </p>
          </section>
        )}

        <section className={`${SECTION} max-w-6xl`}>
          <h2 className={H2}>Real openings, not reposts</h2>
          <dl className="mt-12 grid gap-10 text-center sm:mt-16 md:grid-cols-3 md:gap-12">
            {FACTS.map(([term, body]) => (
              <div key={term}>
                <dt className="text-xl font-semibold text-gray-900 dark:text-white">{term}</dt>
                <dd className="mx-auto mt-2.5 max-w-sm text-pretty text-base leading-relaxed text-gray-600 dark:text-zinc-300">{body}</dd>
              </div>
            ))}
          </dl>
        </section>

        {countries.length > 0 && (
          <section className={`${SECTION} max-w-5xl`}>
            <h2 className={H2}>{countryCount > 1 ? `Hiring in ${n(countryCount)} countries` : "Hiring now"}</h2>
            <ul className="mt-10 grid gap-x-12 sm:mt-14 sm:grid-cols-2 lg:grid-cols-3">
              {countries.map((c) => (
                <li key={c.href} className={`border-b ${LINE}`}>
                  <Link href={c.href} prefetch={false} className="group flex min-h-14 items-center gap-3.5 py-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- flags are small static files */}
                    <img src={flagSrc(c.code)} alt="" width={27} height={18} loading="lazy" className="h-[18px] w-[27px] shrink-0 rounded-[3px] object-cover" />
                    <span className="min-w-0 flex-1 truncate text-base font-medium text-gray-900 underline-offset-4 group-hover:underline dark:text-white">{c.label}</span>
                    <span className="shrink-0 text-sm tabular-nums text-gray-700 dark:text-zinc-300">{n(c.count ?? 0)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="mt-12 flex flex-wrap justify-center gap-x-7 text-base" aria-label="Jobs by role">
              {roles.map((r) => (
                <li key={r.href}>
                  <Link href={r.href} prefetch={false} className={`inline-flex h-11 items-center ${QUIET}`}>{r.label}</Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 flex justify-center gap-7 text-base font-semibold text-gray-900 dark:text-white">
              <Link href="/jobs/in" prefetch={false} className="inline-flex h-11 items-center underline underline-offset-4">All places</Link>
              <Link href="/jobs/roles" prefetch={false} className="inline-flex h-11 items-center underline underline-offset-4">All roles</Link>
            </p>
          </section>
        )}

        <section className={`${SECTION} flex max-w-4xl flex-col items-center text-center sm:py-44`}>
          <h2 className={H2}>{n(stats.thisWeek)} jobs added in the last 7 days</h2>
          <Link href="/jobs" className={`mt-9 ${BUTTON}`}>Browse jobs</Link>
          <p className="mt-6 text-base text-gray-600 dark:text-zinc-300">
            Hiring? <Link href="/employers" className="font-medium text-gray-900 underline underline-offset-4 dark:text-white">Post a job for free</Link>
          </p>
        </section>
      </main>
      {/* Outside <main>, which is its own layer, so the footer never covers it. */}
      <NewRoleToast />
    </>
  );
}

// One of the newest jobs. The title is the link and covers the whole row.
function NewestJob({ job }: { job: HomeJob }) {
  return (
    <li className={`group relative flex flex-col gap-1 border-b py-5 transition-colors hover:bg-gray-900/[0.03] sm:flex-row sm:items-baseline sm:justify-between sm:gap-8 sm:px-4 dark:hover:bg-white/[0.04] ${LINE}`}>
      <div className="min-w-0">
        <h3 className="text-lg font-semibold leading-snug text-gray-900 dark:text-white">
          <Link href={`/jobs/${job.slug}`} prefetch={false} className="underline-offset-4 outline-none after:absolute after:inset-0 group-hover:underline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-gray-900 dark:focus-visible:after:outline-white">
            {job.title}
          </Link>
        </h3>
        <p className="mt-0.5 text-base text-gray-700 dark:text-zinc-300">{[job.company, job.location].filter(Boolean).join(", ")}</p>
      </div>
      <p className="shrink-0 text-base text-gray-900 sm:max-w-[40%] sm:text-right dark:text-zinc-200">{job.pay || job.type}</p>
    </li>
  );
}
