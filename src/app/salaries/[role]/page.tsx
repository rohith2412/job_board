import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LinkGrid from "@/components/LinkGrid";
import { PaySentence } from "@/components/Pay";
import RoleSalariesView from "@/components/RoleSalariesView";
import { LIST_ROLES, ROLE_BY_SLUG, type ListRole } from "@/lib/job-lists";
import { breadcrumbJsonLd, jsonLdString } from "@/lib/job-seo";
import { rolePath } from "@/lib/list-links";
import { getRoleSalaries, getSalaries, roleQuestions, roleWords } from "@/lib/salaries";
import { lockedPayJsonLd } from "@/lib/salary-text";

// Every role is built ahead; its page has nothing to show before its figures.
export const instant = false;

type Props = { params: Promise<{ role: string }> };

export const generateStaticParams = () => LIST_ROLES.map((r) => ({ role: r.slug }));

const heading = (role: ListRole) => `${role.name} Salaries`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const role = ROLE_BY_SLUG.get((await params).role);
  const data = role && (await getRoleSalaries(role.slug));
  if (!role || !data) return { title: "Not found | Reblet", robots: { index: false } };
  const title = `${heading(role)} by ${role.intern ? "City" : "Level, City"} & Company`;
  // No figure here: the page itself asks people to sign in for those.
  const { jobs, companies } = data.salaries;
  const description = `What ${roleWords(role)} pay right now by ${role.intern ? "place" : "level, place"} and company, from ${jobs.toLocaleString("en-US")} open ${jobs === 1 ? "job" : "jobs"} at ${companies.toLocaleString("en-US")} ${companies === 1 ? "company" : "companies"}. Check how your own pay compares.`;
  const url = `https://www.reblet.com/salaries/${role.slug}`;
  return {
    title: `${title} | Reblet`,
    description,
    openGraph: { title, description, type: "website", url, siteName: "Reblet" },
    twitter: { card: "summary", title, description },
    alternates: { canonical: url },
    // A role with too few paid jobs has nothing to say yet.
    ...(Object.keys(data.salaries.groups).length === 0 && { robots: { index: false } }),
  };
}

export default async function RoleSalariesPage({ params }: Props) {
  const role = ROLE_BY_SLUG.get((await params).role);
  const data = role && (await getRoleSalaries(role.slug));
  if (!role || !data) notFound();
  const { salaries, logos } = data;
  const others = (await getSalaries()).salaries.find.roles.filter((r) => r.slug !== role.slug && Boolean(ROLE_BY_SLUG.get(r.slug)?.intern) === Boolean(role.intern));
  const questions = roleQuestions(role, salaries);
  const asOf = new Date(salaries.asOf).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Toronto" });
  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbJsonLd([["Salaries", "/salaries"], [heading(role), `/salaries/${role.slug}`]])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(lockedPayJsonLd({ name: heading(role), path: `/salaries/${role.slug}`, updated: salaries.asOf })) }} />
      <div className="mx-auto max-w-2xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8 lg:max-w-6xl">
        <nav aria-label="Breadcrumb" className="mb-5 flex gap-x-2 text-sm text-gray-500 dark:text-zinc-400">
          <Link href="/salaries" prefetch={false} className="hover:text-gray-900 hover:underline dark:hover:text-zinc-100">Salaries</Link>
          <span aria-hidden className="text-gray-300 dark:text-zinc-600">/</span>
        </nav>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-zinc-100">{heading(role)}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-500 dark:text-zinc-400">
          Taken from open job posts that state their pay, not reported by employees. Updated {asOf}.{" "}
          <Link href={rolePath(role.slug)} prefetch={false} className="font-semibold text-gray-900 underline underline-offset-4 dark:text-zinc-100">See all {roleWords(role)}</Link>
        </p>
        <RoleSalariesView groups={salaries.groups} logos={logos} hourly={Boolean(role.intern)} />
        {questions.length > 0 && (
          <section className="mt-12">
            <h2 className="border-b-2 border-gray-900 pb-3 text-lg font-bold text-gray-900 dark:border-white dark:text-zinc-100">Common questions</h2>
            <dl>
              {questions.map(({ q, a }) => (
                <div key={q} className="border-b border-gray-200 py-4 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-8 dark:border-white/10">
                  <dt className="text-base font-semibold text-gray-900 dark:text-zinc-100">{q}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-gray-600 sm:text-base lg:mt-0 dark:text-zinc-400"><PaySentence text={a} /></dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <div className="mt-12">
          <LinkGrid title="Salaries for other roles" links={others.map((r) => ({ href: `/salaries/${r.slug}`, label: `${r.name} salaries` }))} />
        </div>
      </div>
    </main>
  );
}
