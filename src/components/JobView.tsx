"use client";

import Link from "next/link";
import EmailsListAd from "@/components/EmailsListAd";
import PostedTime from "@/components/PostedTime";
import ApplyButton from "@/components/ApplyButton";
import SignInToApply from "@/components/SignInToApply";
import JobDescription from "@/components/JobDescription";
import ShareButton from "@/components/ShareButton";

type NearbyJob = { slug: string; title: string } | null;
type Props = {
  id: string;
  slug: string;
  title: string;
  company: string;
  companySlug: string;
  logo: string;
  // Ready to show, or "" to leave out. Formatted on the server, so every browser's language shows the same text.
  location: string;
  salary: string;
  type: string;
  remote: boolean;
  createdAt: string;
  text: string;
  // null: applied to on Reblet itself.
  applyHref: string | null;
  prev: NearbyJob;
  next: NearbyJob;
  // company and logo only when it's another company's.
  related: { slug: string; title: string; location: string; company?: string; logo?: string }[];
  // Google's JobPosting data; an empty description means `text`.
  // Null when the job is nowhere Google lists for.
  jsonLd: { description: string; [key: string]: unknown } | null;
  // The list pages this job is in.
  lists: { href: string; label: string }[];
};

// A job page's layout. Everything here is in the page's HTML, for people and search engines alike.
export default function JobView({ id, slug, title, company, companySlug, logo, location, salary, type, remote, createdAt, text, applyHref, prev, next, related, jsonLd, lists }: Props) {
  const jobUrl = `https://www.reblet.com/jobs/${slug}`;
  // Jobs / Software Engineer Jobs / this job. Made here from what the page already carries, so it isn't stored twice.
  const role = lists.find((l) => l.href.startsWith("/jobs/roles/"));
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ label: "Jobs", href: "/jobs" }, ...(role ? [role] : []), { label: title, href: `/jobs/${slug}` }].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: `https://www.reblet.com${c.href}` })),
  };

  // The apply button, full size in the card and compact in the side panel. Anyone can read the job; applying asks a
  // signed-out visitor to sign in first.
  const applyCta = (size: "lg" | "sm") => <SignInToApply job={{ title, company }}>{applyLink(size)}</SignInToApply>;
  const applyLink = (size: "lg" | "sm") =>
    applyHref === null ? (
      <ApplyButton slug={slug} />
    ) : (
      <a
        href={applyHref}
        target="_blank"
        rel="noopener noreferrer"
        data-apply-btn
        className={`${APPLY} ${size === "lg" ? "mt-1 h-12 text-base sm:h-14" : "h-11 text-[15px]"}`}
      >
        Apply
        <svg width={size === "lg" ? 18 : 16} height={size === "lg" ? 18 : 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14" /><path d="M12 5l7 7-7 7" />
        </svg>
      </a>
    );

  return (
    <>
      {/* "<" escaped, so a job's text can't close the tag. */}
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({ ...jsonLd, description: asHtml(jsonLd.description || text) }).replace(/</g, "\\u003c") }}
        />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replace(/</g, "\\u003c") }} />
      <main className="min-h-screen bg-white dark:bg-[#121214]">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:max-w-6xl">
          <nav className="flex min-w-0 items-center gap-3 py-4 sm:py-5">
            <Link prefetch={false}
              href="/jobs"
              className="-my-2 flex shrink-0 items-center gap-2 py-2 text-sm font-medium text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200 transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5" /><path d="M12 19l-7-7 7-7" />
              </svg>
              All Jobs
            </Link>
            <span className="text-gray-300 dark:text-zinc-600">/</span>
            <Link prefetch={false}
              href={`/companies/${companySlug}`}
              className="text-sm font-medium text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200 transition-colors truncate"
            >
              {company}
            </Link>
          </nav>

          {/* The role on the left; on wide screens a sticky summary and related roles fill the right. */}
          <div className="grid gap-5 pb-10 pt-1 sm:pt-3 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8 lg:pb-16">
            <div className="flex min-w-0 flex-col gap-5">
              <article className={`${CARD} flex flex-col gap-5 p-5 sm:gap-6 sm:p-10`}>
                <div className="flex items-center gap-3">
                  <CompanyMark logo={logo} company={company} />
                  <div className="flex-1 min-w-0">
                    <Link prefetch={false}
                      href={`/companies/${companySlug}`}
                      className="text-base font-semibold text-gray-700 dark:text-zinc-300 hover:text-gray-500 dark:hover:text-zinc-400 transition-colors"
                    >
                      {company}
                    </Link>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-400 dark:text-zinc-500 mt-1">
                      {location && (
                        <span className="inline-flex items-start gap-1.5">
                          <svg className="mt-[0.25em] shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          {location}
                        </span>
                      )}
                      {createdAt && <PostedTime date={createdAt} />}
                    </div>
                  </div>
                  <ShareButton title={title} company={company} slug={id} />
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-100 leading-tight tracking-tight break-words">
                  {title}
                </h1>

                {(salary || type || remote) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {salary && <span className={CHIP}>{salary}</span>}
                    {type && <span className={CHIP}>{type}</span>}
                    {remote && <span className={`${CHIP} !text-emerald-700 dark:!text-emerald-400`}>Remote</span>}
                  </div>
                )}

                {text && (
                  <JobDescription text={text} />
                )}

                {applyCta("lg")}
              </article>

              {/* Previous and next roles, with their titles */}
              {(prev || next) && (
                <div className="grid grid-cols-2 gap-3">
                  {prev ? (
                    <Link prefetch={false} href={`/jobs/${prev.slug}`} className={`${CARD} press group flex flex-col gap-1 p-4 transition-colors hover:border-gray-300 dark:hover:border-white/25`}>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-400 dark:text-zinc-500">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                        Previous
                      </span>
                      <span className="line-clamp-2 text-sm font-semibold leading-snug text-gray-800 group-hover:text-gray-950 dark:text-zinc-200 dark:group-hover:text-white">{prev.title}</span>
                    </Link>
                  ) : (
                    <div />
                  )}
                  {next ? (
                    <Link prefetch={false} href={`/jobs/${next.slug}`} className={`${CARD} press group flex flex-col items-end gap-1 p-4 text-right transition-colors hover:border-gray-300 dark:hover:border-white/25`}>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-400 dark:text-zinc-500">
                        Next
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
                      </span>
                      <span className="line-clamp-2 text-sm font-semibold leading-snug text-gray-800 group-hover:text-gray-950 dark:text-zinc-200 dark:group-hover:text-white">{next.title}</span>
                    </Link>
                  ) : (
                    <div />
                  )}
                </div>
              )}
            </div>

            <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-[calc(var(--header-h)+20px)] lg:self-start">
              {/* At a glance (wide screens; phones already see all of this in the card above) */}
              <section aria-label="At a glance" className={`${CARD} hidden flex-col gap-4 p-5 lg:flex`}>
                <div className="flex items-center gap-3">
                  <CompanyMark logo={logo} company={company} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-zinc-100">{company}</p>
                    <Link prefetch={false} href={`/companies/${companySlug}`} className="text-xs font-medium text-gray-500 hover:text-gray-800 hover:underline dark:text-zinc-400 dark:hover:text-zinc-200">
                      View company
                    </Link>
                  </div>
                </div>
                <dl className="flex flex-col divide-y divide-gray-100 text-sm dark:divide-white/10">
                  {salary && <Fact label="Pay" value={salary} />}
                  {type && <Fact label="Type" value={type} />}
                  {location && <Fact label="Location" value={location} />}
                  {remote && <Fact label="Work" value="Remote" />}
                  {createdAt && <Fact label="Posted" value={<PostedTime date={createdAt} bare />} />}
                </dl>
                {applyCta("sm")}
              </section>

              <EmailsListAd side />

              {related.length > 0 && (
                <section aria-labelledby="related-roles" className={`${CARD} p-5`}>
                  <h2 id="related-roles" className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
                    {related.some((r) => !r.company) ? `More at ${company}` : "Similar roles"}
                  </h2>
                  <ul className="-mx-2 mt-2 flex flex-col">
                    {related.map((r) => (
                      <li key={r.slug}>
                        <Link prefetch={false} href={`/jobs/${r.slug}`} className="group flex items-start gap-3 px-2 py-2.5 transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
                          <CompanyMark logo={r.company ? r.logo : logo} company={r.company ?? company} size="xs" />
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 text-sm font-medium leading-snug text-gray-800 group-hover:text-gray-950 dark:text-zinc-200 dark:group-hover:text-white">{r.title}</span>
                            <span className="mt-0.5 block truncate text-xs text-gray-400 dark:text-zinc-500">
                              {[r.company, r.location].filter(Boolean).join(" · ")}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link prefetch={false} href="/jobs" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white">
                    Browse all jobs
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                  </Link>
                </section>
              )}

              {lists.length > 0 && (
                <section aria-labelledby="more-lists" className={`${CARD} p-5`}>
                  <h2 id="more-lists" className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Keep looking</h2>
                  <ul className="mt-2 flex flex-col">
                    {lists.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} prefetch={false} className="block py-1.5 text-sm font-medium text-gray-600 underline-offset-4 hover:text-gray-950 hover:underline dark:text-zinc-400 dark:hover:text-white">{l.label}</Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section aria-labelledby="share-role" className={`${CARD} p-5`}>
                <h2 id="share-role" className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Know someone who&apos;d fit?</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">Send this role to a friend.</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(jobUrl)}`} target="_blank" rel="noopener noreferrer" className={SHARE}>LinkedIn</a>
                  <a href={`https://wa.me/?text=${encodeURIComponent(`${title} at ${company} ${jobUrl}`)}`} target="_blank" rel="noopener noreferrer" className={SHARE}>WhatsApp</a>
                  <a href={`https://x.com/intent/tweet?text=${encodeURIComponent(`${title} at ${company}`)}&url=${encodeURIComponent(jobUrl)}`} target="_blank" rel="noopener noreferrer" className={SHARE}>X</a>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </main>
    </>
  );
}

// Google wants a job's description as HTML, with its paragraphs marked.
const asHtml = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => `<p>${p.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</p>`)
    .join("");

// Square, thin-bordered and black and white, like the job list and the tracker.
const CARD = "border border-gray-200 bg-white dark:border-white/10 dark:bg-[#121214]";
const CHIP = "inline-flex items-center border border-gray-200 px-2.5 py-1 text-[13px] font-medium text-gray-700 dark:border-white/15 dark:text-zinc-300";
const SHARE =
  "press flex h-10 items-center justify-center border border-gray-200 text-sm font-medium text-gray-700 transition-colors hover:border-gray-900 hover:text-gray-900 dark:border-white/15 dark:text-zinc-300 dark:hover:border-white dark:hover:text-white";
// The same Apply as the job list's cards: white, a black edge and a hard shadow that presses in.
const APPLY =
  "flex w-full items-center justify-center gap-2.5 border-2 border-black bg-white font-semibold text-black shadow-[0_4px_0_0_#000] transition-all hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#000] active:translate-y-[4px] active:shadow-none dark:border-white dark:shadow-[0_4px_0_0_rgba(255,255,255,0.35)] dark:hover:shadow-[0_2px_0_0_rgba(255,255,255,0.35)]";

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
      <dt className="shrink-0 text-gray-400 dark:text-zinc-500">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-gray-800 dark:text-zinc-200">{value}</dd>
    </div>
  );
}

// The company's logo, or its first letter on a black square when there's no logo.
function CompanyMark({ logo, company, size = "md" }: { logo?: string; company: string; size?: "xs" | "sm" | "md" }) {
  const box = size === "xs" ? "h-8 w-8 text-xs" : size === "sm" ? "h-10 w-10 text-sm" : "h-12 w-12 text-base";
  return logo ? (
    // eslint-disable-next-line @next/next/no-img-element -- company logos come from many hosts
    <img src={logo} alt="" className={`${box} shrink-0 border border-gray-200 bg-white object-contain p-1 dark:border-white/15`} />
  ) : (
    <span aria-hidden="true" className={`${box} flex shrink-0 items-center justify-center bg-gray-900 font-bold text-white dark:bg-white dark:text-black`}>
      {company.charAt(0)}
    </span>
  );
}
