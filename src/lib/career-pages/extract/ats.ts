import type { CareerPageType } from "@/models/MonitoredCompany";
import { countryName, decodeEntities, finish, place, postedDate, salaryText, textOf, type ExtractedJob } from "./normalize";
import { ReadFailure, type Io } from "./io";
import { sitemapReader } from "./sitemap";

// Readers for the public job feeds job-board systems publish for companies' career pages. Each lists every open
// job; those that list without descriptions can fetch one job's description (done only for jobs we publish).
export type ReadResult = { jobs: ExtractedJob[]; complete: boolean };
export type Described = Pick<ExtractedJob, "externalId" | "description">;
export type Reader = {
  // sample: read only the first page, enough to tell whether a board has jobs here (finding new companies).
  list(token: string, io: Io, opts?: { sample?: boolean }): Promise<ReadResult>;
  describe?(job: ExtractedJob, token: string, io: Io): Promise<Partial<ExtractedJob>>;
  // Every job's description in one request, where the list leaves them out but the feed can include them: kinder to
  // the board than asking for many jobs one by one (Workable refuses that after a few).
  describeAll?(token: string, io: Io): Promise<Described[]>;
};

const enc = encodeURIComponent;
const shape = (host: string) => new ReadFailure("parse_error", `${host} didn't return the job list it usually does.`);

// ---- Greenhouse ----
type GhJob = { id: number; title: string; location?: { name?: string }; absolute_url: string; first_published?: string; updated_at?: string; offices?: { name?: string; location?: string }[]; departments?: { name?: string }[] };
const greenhouse: Reader = {
  async list(token, io) {
    const data = await io.json<{ jobs?: GhJob[] }>(`https://boards-api.greenhouse.io/v1/boards/${enc(token)}/jobs`);
    if (!Array.isArray(data.jobs)) throw shape("Greenhouse");
    return {
      complete: true,
      jobs: data.jobs.map((j) =>
        finish({
          externalId: String(j.id),
          title: j.title,
          url: j.absolute_url,
          locations: (j.location?.name ?? "").split(/;|\s\|\s/).map((s) => s.trim()),
          remote: false,
          department: j.departments?.[0]?.name ?? "",
          employmentType: "",
          postedAt: postedDate(j.first_published),
          description: "",
          salary: "",
        })
      ),
    };
  },
  async describe(job, token, io) {
    const data = await io.json<{ content?: string }>(`https://boards-api.greenhouse.io/v1/boards/${enc(token)}/jobs/${enc(job.externalId)}`);
    return { description: textOf(data.content ?? "") };
  },
  async describeAll(token, io) {
    const data = await io.json<{ jobs?: { id: number; content?: string }[] }>(`https://boards-api.greenhouse.io/v1/boards/${enc(token)}/jobs?content=true`, { maxBytes: 60_000_000 });
    if (!Array.isArray(data.jobs)) throw shape("Greenhouse");
    return data.jobs.map((j) => ({ externalId: String(j.id), description: textOf(j.content ?? "") }));
  },
};

// ---- Lever ----
type LeverJob = {
  id: string;
  text: string;
  categories?: { location?: string; allLocations?: string[]; commitment?: string; team?: string };
  workplaceType?: string;
  hostedUrl: string;
  descriptionPlain?: string;
  additionalPlain?: string;
  lists?: { text: string; content: string }[];
  salaryRange?: { min?: number; max?: number; currency?: string; interval?: string };
  createdAt?: number;
  country?: string;
};
const lever: Reader = {
  async list(token, io) {
    const data = await io.json<LeverJob[]>(`https://api.lever.co/v0/postings/${enc(token)}?mode=json`);
    if (!Array.isArray(data)) throw shape("Lever");
    return {
      complete: true,
      jobs: data.map((j) =>
        finish({
          externalId: j.id,
          title: j.text,
          url: j.hostedUrl,
          locations: j.categories?.allLocations?.length ? j.categories.allLocations : [j.categories?.location ?? ""],
          remote: j.workplaceType === "remote",
          department: j.categories?.team ?? "",
          employmentType: j.categories?.commitment ?? "",
          postedAt: postedDate(j.createdAt),
          description: [j.descriptionPlain, (j.lists ?? []).map((l) => `${l.text}\n${textOf(l.content)}`).join("\n\n"), j.additionalPlain].filter(Boolean).join("\n\n").trim().slice(0, 20_000),
          salary: salaryText(j.salaryRange?.min, j.salaryRange?.max, j.salaryRange?.currency, j.salaryRange?.interval),
        })
      ),
    };
  },
};

// ---- Ashby ----
type AshbyJob = {
  id: string;
  title: string;
  location?: string;
  secondaryLocations?: { location?: string }[];
  isRemote?: boolean;
  workplaceType?: string;
  jobUrl: string;
  descriptionPlain?: string;
  publishedAt?: string;
  isListed?: boolean;
  department?: string;
  employmentType?: string;
  compensation?: { compensationTierSummary?: string };
};
const ashby: Reader = {
  async list(token, io) {
    const data = await io.json<{ jobs?: AshbyJob[] }>(`https://api.ashbyhq.com/posting-api/job-board/${enc(token)}?includeCompensation=true`);
    if (!Array.isArray(data.jobs)) throw shape("Ashby");
    return {
      complete: true,
      jobs: data.jobs
        .filter((j) => j.isListed !== false)
        .map((j) =>
          finish({
            externalId: j.id,
            title: j.title,
            url: j.jobUrl,
            locations: [j.location ?? "", ...(j.secondaryLocations ?? []).map((l) => l.location ?? "")],
            remote: Boolean(j.isRemote) || j.workplaceType === "Remote",
            department: j.department ?? "",
            employmentType: j.employmentType ?? "",
            postedAt: postedDate(j.publishedAt),
            description: (j.descriptionPlain ?? "").slice(0, 20_000),
            salary: j.compensation?.compensationTierSummary ?? "",
          })
        ),
    };
  },
};

// ---- SmartRecruiters ----
type SrJob = { id: string; name: string; location?: { city?: string; region?: string; country?: string; remote?: boolean; fullLocation?: string }; releasedDate?: string; typeOfEmployment?: { label?: string }; department?: { label?: string } };
const smartrecruiters: Reader = {
  async list(token, io) {
    const jobs: SrJob[] = [];
    let complete = false;
    for (let offset = 0; offset < 2000; offset += 100) {
      const page = await io.json<{ content?: SrJob[]; totalFound?: number }>(`https://api.smartrecruiters.com/v1/companies/${enc(token)}/postings?limit=100&offset=${offset}`);
      if (!Array.isArray(page.content)) throw shape("SmartRecruiters");
      jobs.push(...page.content);
      if (!page.content.length || jobs.length >= (page.totalFound ?? 0)) {
        complete = true;
        break;
      }
    }
    return {
      complete,
      jobs: jobs.map((j) =>
        finish({
          externalId: j.id,
          title: j.name,
          url: `https://jobs.smartrecruiters.com/${enc(token)}/${enc(j.id)}`,
          locations: [j.location?.fullLocation || place(j.location?.city, j.location?.region, countryName(j.location?.country))],
          remote: Boolean(j.location?.remote),
          department: j.department?.label ?? "",
          employmentType: j.typeOfEmployment?.label ?? "",
          postedAt: postedDate(j.releasedDate),
          description: "",
          salary: "",
        })
      ),
    };
  },
  async describe(job, token, io) {
    const data = await io.json<{ jobAd?: { sections?: Record<string, { title?: string; text?: string }> } }>(`https://api.smartrecruiters.com/v1/companies/${enc(token)}/postings/${enc(job.externalId)}`);
    return { description: Object.values(data.jobAd?.sections ?? {}).map((s) => [s.title, textOf(s.text ?? "")].filter(Boolean).join("\n")).join("\n\n").slice(0, 20_000) };
  },
};

// ---- Workday ----
// The token is "<tenant>.<data centre>/<site>", e.g. "nvidia.wd5/NVIDIAExternalCareerSite".
type WdJob = { title: string; externalPath: string; locationsText?: string; postedOn?: string; bulletFields?: string[]; remoteType?: string };
const WORKDAY_PAGE = 20;
const WORKDAY_MAX_PAGES = 50;

function workday(token: string) {
  const [hostPart, site] = token.split("/");
  const tenant = hostPart.split(".")[0];
  const origin = `https://${hostPart}.myworkdayjobs.com`;
  return { origin, site, api: `${origin}/wday/cxs/${enc(tenant)}/${enc(site)}` };
}

// Workday says when a job was posted in words: "Posted Today", "Posted 3 Days Ago", "Posted 30+ Days Ago".
export function workdayPostedOn(text: string | undefined, now = Date.now()): Date | null {
  if (!text) return null;
  if (/today/i.test(text)) return new Date(now);
  if (/yesterday/i.test(text)) return new Date(now - 86_400_000);
  const m = text.match(/(\d+)(\+)?\s*days?\s*ago/i);
  if (!m || m[2]) return null;
  return new Date(now - Number(m[1]) * 86_400_000);
}

const workdayReader: Reader = {
  async list(token, io, opts) {
    const { origin, site, api } = workday(token);
    const all: WdJob[] = [];
    let total = Infinity;
    let complete = false;
    for (let page = 0; page < (opts?.sample ? 1 : WORKDAY_MAX_PAGES); page++) {
      const data = await io.json<{ total?: number; jobPostings?: WdJob[] }>(`${api}/jobs`, {
        method: "POST",
        body: JSON.stringify({ appliedFacets: {}, limit: WORKDAY_PAGE, offset: page * WORKDAY_PAGE, searchText: "" }),
      });
      if (!Array.isArray(data.jobPostings)) throw shape("Workday");
      // Workday gives the total only on the first page.
      if (page === 0) total = data.total ?? Infinity;
      all.push(...data.jobPostings);
      if (data.jobPostings.length < WORKDAY_PAGE || all.length >= total) {
        complete = true;
        break;
      }
    }
    return {
      complete,
      jobs: all.map((j) => {
        // "3 Locations" names no place; the job's own page does (read when the job is published).
        const known = j.locationsText && !/^\d+ locations?$/i.test(j.locationsText) ? [j.locationsText] : [];
        return finish({
          externalId: j.bulletFields?.[0] || j.externalPath,
          title: j.title,
          url: `${origin}/${site}${j.externalPath}`,
          locations: known,
          remote: /remote/i.test(j.remoteType ?? ""),
          department: "",
          employmentType: "",
          postedAt: workdayPostedOn(j.postedOn),
          description: "",
          salary: "",
        });
      }),
    };
  },
  async describe(job, token, io) {
    const { api, site, origin } = workday(token);
    const path = job.url.slice(`${origin}/${site}`.length);
    const data = await io.json<{ jobPostingInfo?: { jobDescription?: string; location?: string; additionalLocations?: string[]; startDate?: string; timeType?: string; country?: { descriptor?: string } } }>(`${api}${path}`);
    const info = data.jobPostingInfo;
    if (!info) throw shape("Workday");
    const locations = [info.location ?? "", ...(info.additionalLocations ?? [])].filter(Boolean);
    if (info.country?.descriptor && locations.length === 1) locations[0] = place(locations[0], info.country.descriptor);
    return {
      description: textOf(info.jobDescription ?? ""),
      ...(locations.length ? { locations } : {}),
      ...(info.timeType ? { employmentType: info.timeType } : {}),
      ...(postedDate(info.startDate) && !job.postedAt ? { postedAt: postedDate(info.startDate) } : {}),
    };
  },
};

// ---- Workable ----
type WorkableJob = {
  title: string;
  shortcode: string;
  url: string;
  city?: string;
  state?: string;
  country?: string;
  telecommuting?: boolean;
  published_on?: string;
  created_at?: string;
  employment_type?: string;
  department?: string;
  locations?: { country?: string; city?: string; region?: string; hidden?: boolean }[];
};
const workable: Reader = {
  async list(token, io) {
    const data = await io.json<{ jobs?: WorkableJob[] }>(`https://apply.workable.com/api/v1/widget/accounts/${enc(token)}`);
    if (!Array.isArray(data.jobs)) throw shape("Workable");
    return {
      complete: true,
      jobs: data.jobs.map((j) =>
        finish({
          externalId: j.shortcode,
          title: j.title,
          url: j.url || `https://apply.workable.com/${enc(token)}/j/${enc(j.shortcode)}/`,
          locations: j.locations?.length ? j.locations.filter((l) => !l.hidden).map((l) => place(l.city, l.region, l.country)) : [place(j.city, j.state, j.country)],
          remote: Boolean(j.telecommuting),
          department: j.department ?? "",
          employmentType: j.employment_type ?? "",
          postedAt: postedDate(j.published_on || j.created_at),
          description: "",
          salary: "",
        })
      ),
    };
  },
  async describe(job, token, io) {
    const data = await io.json<{ description?: string; requirements?: string; benefits?: string }>(`https://apply.workable.com/api/v2/accounts/${enc(token)}/jobs/${enc(job.externalId)}`);
    return { description: textOf([data.description, data.requirements, data.benefits].filter(Boolean).join("<br>")) };
  },
  async describeAll(token, io) {
    const data = await io.json<{ jobs?: { shortcode: string; description?: string }[] }>(`https://apply.workable.com/api/v1/widget/accounts/${enc(token)}?details=true`);
    if (!Array.isArray(data.jobs)) throw shape("Workable");
    return data.jobs.map((j) => ({ externalId: j.shortcode, description: textOf(j.description ?? "") }));
  },
};

// ---- Recruitee ----
type RecruiteeOffer = {
  id: number;
  title: string;
  careers_url: string;
  city?: string;
  state_name?: string;
  country?: string;
  locations?: { city?: string; state?: string; country?: string }[];
  remote?: boolean;
  published_at?: string;
  description?: string;
  requirements?: string;
  employment_type_code?: string;
  department?: string;
  salary?: { min?: string | number; max?: string | number; currency?: string; period?: string };
};
const recruitee: Reader = {
  async list(token, io) {
    const data = await io.json<{ offers?: RecruiteeOffer[] }>(`https://${enc(token)}.recruitee.com/api/offers/`);
    if (!Array.isArray(data.offers)) throw shape("Recruitee");
    return {
      complete: true,
      jobs: data.offers.map((o) =>
        finish({
          externalId: String(o.id),
          title: o.title,
          url: o.careers_url,
          locations: o.locations?.length ? o.locations.map((l) => place(l.city, l.state, l.country)) : [place(o.city, o.state_name, o.country)],
          remote: Boolean(o.remote),
          department: o.department ?? "",
          employmentType: (o.employment_type_code ?? "").replace(/_/g, " "),
          postedAt: postedDate(o.published_at),
          description: textOf([o.description, o.requirements].filter(Boolean).join("<br>")),
          salary: salaryText(Number(o.salary?.min) || null, Number(o.salary?.max) || null, o.salary?.currency || "USD", o.salary?.period ?? ""),
        })
      ),
    };
  },
};

// ---- BambooHR ----
type BambooJob = {
  id: string | number;
  jobOpeningName: string;
  departmentLabel?: string;
  employmentStatusLabel?: string;
  location?: { city?: string; state?: string };
  atsLocation?: { city?: string; state?: string; province?: string; country?: string };
  isRemote?: boolean | null;
  locationType?: string;
};
const bamboohr: Reader = {
  async list(token, io) {
    const data = await io.json<{ result?: BambooJob[] }>(`https://${enc(token)}.bamboohr.com/careers/list`);
    if (!Array.isArray(data.result)) throw shape("BambooHR");
    return {
      complete: true,
      jobs: data.result.map((j) =>
        finish({
          externalId: String(j.id),
          title: j.jobOpeningName,
          url: `https://${token}.bamboohr.com/careers/${enc(String(j.id))}`,
          locations: [place(j.atsLocation?.city ?? j.location?.city, j.atsLocation?.state ?? j.atsLocation?.province ?? j.location?.state, j.atsLocation?.country)],
          remote: Boolean(j.isRemote) || j.locationType === "1",
          department: j.departmentLabel ?? "",
          employmentType: j.employmentStatusLabel ?? "",
          postedAt: null,
          description: "",
          salary: "",
        })
      ),
    };
  },
  async describe(job, token, io) {
    const data = await io.json<{ result?: { jobOpening?: { description?: string; datePosted?: string } } }>(`https://${enc(token)}.bamboohr.com/careers/${enc(job.externalId)}/detail`);
    const o = data.result?.jobOpening;
    return { description: textOf(o?.description ?? ""), ...(postedDate(o?.datePosted) ? { postedAt: postedDate(o?.datePosted) } : {}) };
  },
};

// ---- Personio ----
function tag(xml: string, name: string) {
  const m = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? decodeEntities(m[1].replace(/^<!\[CDATA\[|\]\]>$/g, "")).trim() : "";
}
const personioDescription = (position: string) =>
  textOf([...position.matchAll(/<jobDescription>([\s\S]*?)<\/jobDescription>/g)].map((m) => `${tag(m[1], "name")}\n${tag(m[1], "value")}`).join("<br>"));
const personio: Reader = {
  async list(token, io) {
    const read = async (query: string) => {
      const xml = await io.text(`https://${enc(token)}.jobs.personio.de/xml${query}`, { headers: { Accept: "application/xml" } });
      if (!/<workzag-jobs/.test(xml)) throw shape("Personio");
      return [...xml.matchAll(/<position>([\s\S]*?)<\/position>/g)].map((m) => m[1]);
    };
    const positions = await read("?language=en");
    // A job the company didn't write in English comes without its description there; the company's own language has it.
    const own = new Map<string, string>();
    if (positions.some((p) => !personioDescription(p))) {
      for (const p of await read("").catch(() => [])) own.set(tag(p, "id"), personioDescription(p));
    }
    return {
      complete: true,
      jobs: positions.map((p) => {
        const id = tag(p, "id");
        const offices = [tag(p, "office"), ...[...(tag(p, "additionalOffices").matchAll(/<office>([\s\S]*?)<\/office>/g))].map((m) => decodeEntities(m[1]))];
        return finish({
          externalId: id,
          title: tag(p, "name"),
          url: tag(p, "applyUrl") || `https://${token}.jobs.personio.de/job/${enc(id)}`,
          locations: offices,
          remote: /remote/i.test(offices.join(" ")),
          department: tag(p, "department"),
          employmentType: [tag(p, "employmentType"), tag(p, "schedule")].filter(Boolean).join(", "),
          postedAt: postedDate(tag(p, "createdAt")),
          description: personioDescription(p) || (own.get(id) ?? ""),
          salary: "",
        });
      }),
    };
  },
};

// Systems with a public feed. Teamtailor and Jobvite publish none without a key, so their pages are read instead.
export const READERS: Partial<Record<CareerPageType, Reader>> = {
  sitemap: sitemapReader,
  greenhouse,
  lever,
  ashby,
  smartrecruiters,
  workday: workdayReader,
  workable,
  recruitee,
  bamboohr,
  personio,
};
