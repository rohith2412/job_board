// What a company's page says about its open jobs. Everything here is worked out from the jobs themselves.
import { levelOf } from "@/lib/job-levels";
import { jobCountries } from "@/lib/job-location";
import { buildPlaces, rolesOf, slugify } from "@/lib/job-lists";
import { prettyLocation } from "@/lib/place-names";
import { formatSalary, slugifyCompany } from "@/lib/utils";

export type CompanyJob = { slug: string; title: string; company: string; location?: string; salary?: string; experienceType?: string; createdAt?: string };
export type Question = { q: string; a: string };

const n = (v: number) => v.toLocaleString("en-US");
const jobs = (v: number) => `${n(v)} ${v === 1 ? "job" : "jobs"}`;
const list = (xs: string[]) => (xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

// The most common first; equal ones keep the order they came in.
function tally(values: string[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

export function companyFacts(open: CompanyJob[]) {
  const byLabel = tally(open.map((j) => j.location ?? "").filter(Boolean));
  // A job in several places counts once in each.
  const places = buildPlaces(byLabel.map(([label, count]) => ({ label, jobs: count, newest: "" })));
  // Its cities, or failing those its countries, or failing those whatever the jobs say.
  const named = (kind: string) => places.filter((p) => p.kind === kind).map((p) => p.name);
  const cities = named("city"), countries = named("country");
  const where = cities.length ? cities : countries.length ? countries : [...new Set(byLabel.map(([label]) => prettyLocation(label)))];
  const country = tally(open.flatMap((j) => jobCountries(j.location ?? "")))[0]?.[0];
  return {
    total: open.length,
    where,
    places: places.map((p) => ({ slug: p.slug, name: p.name, kind: p.kind, jobs: p.jobs })),
    // The address of the country with the most of its jobs.
    country: country ? slugify(country) : undefined,
    roles: tally(open.flatMap((j) => rolesOf(j.title, j.experienceType).map((r) => r.slug))),
    remote: open.filter((j) => /remote/i.test(j.location ?? "")).length,
    internships: open.filter((j) => levelOf(j.title, j.experienceType) === "Internship").length,
    entry: open.filter((j) => levelOf(j.title, j.experienceType) === "Entry level").length,
    paid: open.filter((j) => j.salary),
  };
}
export type CompanyFacts = ReturnType<typeof companyFacts>;

// The questions people search for with a company's name, answered from its open jobs.
export function companyQuestions(company: string, f: CompanyFacts): Question[] {
  const where = f.where.slice(0, 3);
  const more = f.where.length - where.length;
  const early = [f.internships ? `${n(f.internships)} ${f.internships === 1 ? "internship" : "internships"}` : "", f.entry ? `${n(f.entry)} entry-level ${f.entry === 1 ? "job" : "jobs"}` : ""].filter(Boolean);
  const example = f.paid[0];
  return [
    { q: `Is ${company} hiring right now?`, a: `Yes. ${company} has ${jobs(f.total)} open${where.length ? `, in ${more > 0 ? `${where.join("; ")} and ${n(more)} more ${more === 1 ? "place" : "places"}` : where.join("; ")}` : ""}.` },
    {
      q: `Does ${company} have remote jobs?`,
      a: f.remote === 0 ? `None of ${company}'s open jobs are listed as remote right now.` : f.remote === f.total ? (f.total === 1 ? "Yes. Its one open job is listed as remote." : `Yes. All ${n(f.total)} of its open jobs are listed as remote.`) : `Yes. ${n(f.remote)} of its ${n(f.total)} open jobs ${f.remote === 1 ? "is" : "are"} listed as remote.`,
    },
    { q: `Does ${company} hire interns or new graduates?`, a: early.length ? `Yes. It has ${list(early)} open.` : `It has no internships or entry-level jobs open right now.` },
    ...(example ? [{ q: `What does ${company} pay?`, a: `${f.paid.length === f.total ? "Every open job states" : `${n(f.paid.length)} of its ${n(f.total)} open jobs ${f.paid.length === 1 ? "states" : "state"}`} the pay. For example, ${example.title}: ${formatSalary(example.salary!)}.` }] : []),
    { q: `How do I apply to ${company}?`, a: `Open a job above and choose Apply. You apply to ${company} directly.` },
  ];
}

// Up to 9 other companies, leaving out this one.
export const others = (companies: { name: string; jobs: number }[], company: string) => companies.filter((c) => slugifyCompany(c.name) && slugifyCompany(c.name) !== slugifyCompany(company)).slice(0, 9);
