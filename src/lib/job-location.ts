// Turns free-form job location strings ("Toronto, ON or Vancouver, BC (Hybrid)", "Remote (US & Canada)")
// into the places and countries Google for Jobs structured data expects.

import { CITIES } from "./place-names";

const CA_PROVINCE_CODES = new Set(["ON", "BC", "QC", "AB", "MB", "SK", "NB", "NS", "PE", "NL", "YT", "NT", "NU"]);
const CA_PROVINCE_NAMES =
  /\b(alberta|british columbia|manitoba|new brunswick|newfoundland|nova scotia|ontario|prince edward island|qu[eé]bec|saskatchewan|yukon|northwest territories|nunavut)\b/i;
const US_MENTION = /\b(us|usa|u\.s\.|united states)\b/i;

export type JobPlace = { locality: string; region: string; country: "US" | "CA" };

export type ParsedJobLocation = {
  places: JobPlace[];
  remote: boolean;
  remoteCountries: ("US" | "CA")[];
  // Countries named with no city ("United States", "Canada - Remote"), for jobs that give nothing more exact.
  countries: ("US" | "CA")[];
};

function isCanadian(text: string, region: string) {
  return /canada/i.test(text) || CA_PROVINCE_CODES.has(region.toUpperCase()) || CA_PROVINCE_NAMES.test(region);
}

const COUNTRY_WORDS: Record<string, "US" | "CA"> = {
  "united states": "US", "united states of america": "US", us: "US", usa: "US", "u.s.": "US", "u.s.a.": "US", america: "US",
  canada: "CA",
};
const countryOf = (text: string) => COUNTRY_WORDS[text.trim().toLowerCase()];
const isRegion = (text: string) => {
  const t = text.trim();
  return CA_PROVINCE_CODES.has(t) || US_STATE_SET.has(t) || new RegExp(`^(${US_STATE_NAMES})$`, "i").test(t) || new RegExp(`^${CA_PROVINCE_NAMES.source}$`, "i").test(t);
};

// One place from a location: "San Francisco Office" → San Francisco, CA; "Canada - Toronto" → Toronto, ON;
// "Boston - Massachusetts" → Boston, Massachusetts; "Remote - US" or "United States" → only the country.
// Google's job listings want the state or province with every city, so well-known cities get theirs.
function placeFrom(part: string): { place?: JobPlace; country?: "US" | "CA" } {
  let p = part
    .replace(/\s*[-–]?\s*\b(office|hq|headquarters)\b\.?$/i, "")
    .replace(/\s*[-–]?\s*\bremote\b(\s+(within|in|from|only))?\s*[-–]?\s*/gi, " ")
    .replace(/^[\s,–-]+|[\s,–-]+$/g, "")
    .trim();
  let country: "US" | "CA" | undefined;
  const dash = p.split(/\s+[-–]\s+/);
  if (dash.length === 2) {
    const [a, b] = dash;
    if (countryOf(a)) [country, p] = [countryOf(a), b];
    else if (countryOf(b)) [country, p] = [countryOf(b), a];
    else if (isRegion(b)) p = `${a}, ${b}`;
  }
  if (!p) return country ? { country } : {};
  let [locality = "", region = ""] = p.split(",").map((s) => s.trim());
  if (!region && countryOf(locality)) return { country: countryOf(locality) };
  // A state or province alone ("California", "Ontario"); "CA" alone could be California or Canada, so it stays as is.
  if (!region && locality !== "CA" && isRegion(locality)) return { place: { locality: "", region: locality, country: country ?? (isCanadian(part, locality) ? "CA" : "US") } };
  if (region && countryOf(region) && !isRegion(region)) [country, region] = [countryOf(region), ""];
  if (!region) {
    const known = CITIES[locality.toLowerCase()];
    if (known) [locality, region] = known.split(",").map((s) => s.trim());
  }
  if (!locality) return country ? { country } : {};
  return { place: { locality, region, country: country ?? (isCanadian(part, region) ? "CA" : "US") } };
}

export function parseJobLocation(location: string | undefined): ParsedJobLocation {
  const raw = (location ?? "").trim();
  const remote = /\bremote\b/i.test(raw);
  const notes = [...raw.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]).join(" ");
  const withoutNotes = raw.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();

  const found = withoutNotes
    .split(/\s+or\s+|;|\s·\s|\s\|\s/i)
    .map((part) => part.trim())
    .filter((part) => part && !/^remote$/i.test(part))
    .map(placeFrom);
  const places = found.flatMap((f) => (f.place ? [f.place] : []));
  const countries = [...new Set(found.flatMap((f) => (f.country && !f.place ? [f.country] : [])))];

  const remoteCountries: ("US" | "CA")[] = [];
  if (remote) {
    const scope = `${notes} ${withoutNotes}`;
    if (US_MENTION.test(scope)) remoteCountries.push("US");
    if (/canada/i.test(scope) || CA_PROVINCE_NAMES.test(scope)) remoteCountries.push("CA");
    if (remoteCountries.length === 0) remoteCountries.push(...new Set([...places.map((p) => p.country), ...countries]));
    if (remoteCountries.length === 0) remoteCountries.push("US");
  }

  return { places, remote, remoteCountries, countries };
}

// Currency for structured data: explicit in the salary text, otherwise inferred from where the job is.
export function salaryCurrency(salary: string, parsed: ParsedJobLocation): "USD" | "CAD" {
  if (/\bCAD\b|C\$/.test(salary)) return "CAD";
  if (/\bUSD\b|US\$/.test(salary)) return "USD";
  const countries = new Set([...parsed.places.map((p) => p.country), ...parsed.remoteCountries]);
  return countries.size === 1 && countries.has("CA") ? "CAD" : "USD";
}

const US_STATE_CODES =
  "AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC";
const US_STATE_NAMES =
  "alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming";
const US_STATE_SET = new Set(US_STATE_CODES.split("|"));
// Names match in any case; state codes and "US" only in capitals, so words like "or" and "us" don't count.
const US_NAMES = new RegExp(`\\b(united states|usa|u\\.s\\.|d\\.c\\.|${US_STATE_NAMES})\\b`, "i");
const US_CODES = new RegExp(`(^|[\\s,(])(US|${US_STATE_CODES})\\b`);
const CANADA_PATTERN = new RegExp(
  `\\bcanada\\b|,\\s*(${[...CA_PROVINCE_CODES].join("|")})\\b|${CA_PROVINCE_NAMES.source}|` +
    "\\b(toronto|montr[eé]al|kanata|markham|mississauga|laval|thornhill|dorval|saint-laurent|regina|calgary|ottawa|waterloo|edmonton|winnipeg)\\b",
  "i"
);

// Cities companies write with no state or country ("San Francisco", "NYC (Remote)"). Only looked at when the label names no
// country of its own, and never when it names somewhere else ("San Jose, Costa Rica", "London or Boston").
const US_CITIES =
  /\b(san francisco|los angeles|palo alto|san jose|sunnyvale|chicago|boston|santa clara|atlanta|austin|nyc|bellevue|seattle|denver|philadelphia|mountain view|miami|san diego|berkeley|dallas|houston|menlo park|jersey city|phoenix|san mateo|redwood city|cupertino|santa monica|brooklyn|manhattan|pittsburgh|minneapolis|detroit|salt lake city|las vegas|nashville|charlotte|raleigh|boulder|bay area)\b|\bSF\b|\bU\.S\.(?!\w)/i;
const CA_CITIES = /\bvancouver\b/i;
const ELSEWHERE =
  /\b(uk|united kingdom|england|scotland|ireland|london|germany|france|paris|spain|portugal|netherlands|poland|switzerland|israel|india|china|japan|singapore|philippines|australia|new zealand|brazil|brasil|mexico|m[eé]xico|costa rica|chile|argentina|colombia|peru|cuba|uruguay|panama|south africa|emea|apac|latam)\b/i;

// Country names a job location mentions ("Toronto, ON or Palo Alto, CA" → Canada and United States).
// Locations that name no country, like "Remote" or "Multiple Locations", get none.
export function jobCountries(location: string | undefined): string[] {
  const text = location ?? "";
  const countries: string[] = [];
  const canada = CANADA_PATTERN.test(text) || /\bCAN\b/.test(text);
  const us = US_NAMES.test(text) || US_CODES.test(text);
  if (us) countries.push("United States");
  if (canada) countries.push("Canada");
  if (/\bindia\b/i.test(text)) countries.push("India");
  if (countries.length === 0 && !ELSEWHERE.test(text)) {
    if (US_CITIES.test(text)) countries.push("United States");
    if (CA_CITIES.test(text)) countries.push("Canada");
  }
  return countries;
}

const PROVINCES: Record<string, string> = {
  AB: "alberta", BC: "british columbia", MB: "manitoba", NB: "new brunswick", NL: "newfoundland",
  NS: "nova scotia", NT: "northwest territories", NU: "nunavut", ON: "ontario", PE: "prince edward island",
  QC: "qu[eé]bec", SK: "saskatchewan", YT: "yukon",
};
const STATES: Record<string, string> = Object.fromEntries(
  US_STATE_CODES.split("|").map((code, i) => [code, US_STATE_NAMES.split("|")[i] ?? "district of columbia"])
);
const CITY_SHORTHANDS: Record<string, string> = {
  nyc: "new york",
  sf: "san francisco",
  la: "los angeles",
  dc: "washington, d\\.c\\.",
  "bay area": "san francisco|san jose|palo alto|mountain view|sunnyvale|santa clara|menlo park|san mateo|foster city|redwood city|oakland",
  gta: "toronto|mississauga|markham|thornhill|brampton|vaughan|oakville",
  mtl: "montr[eé]al",
  yvr: "vancouver",
};
const COUNTRY_NAMES: Record<string, string> = {
  us: "United States", usa: "United States", america: "United States", "united states": "United States",
  canada: "Canada", india: "India",
};

// Extra location patterns (regex sources) a search term stands for: "bc" → British Columbia, "nyc" → New York,
// "texas" → TX. Returns the country name too when the term names one, so country-wide matches can be added.
export function locationSearchTerms(query: string): { patterns: string[]; country?: string } {
  const q = query.trim().toLowerCase().replace(/\s+/g, " ");
  const patterns: string[] = [];
  const code = q.toUpperCase();
  const region = PROVINCES[code] ?? (STATES[code] !== "district of columbia" ? STATES[code] : undefined);
  if (region) patterns.push(`${region}|,\\s*${code}\\b`);
  for (const [abbr, name] of [...Object.entries(PROVINCES), ...Object.entries(STATES)]) {
    if (new RegExp(`^(${name})$`, "i").test(q)) patterns.push(`${name}|,\\s*${abbr}\\b`);
  }
  if (CITY_SHORTHANDS[q]) patterns.push(CITY_SHORTHANDS[q]);
  return { patterns, country: COUNTRY_NAMES[q] };
}

// A state or province as its two-letter code: "California" → "CA", "Québec" → "QC", "TX" → "TX". Unknown → "".
export function regionCode(region: string): string {
  const r = region.trim();
  if (US_STATE_SET.has(r.toUpperCase()) || CA_PROVINCE_CODES.has(r.toUpperCase())) return r.toUpperCase();
  const name = r.toLowerCase();
  const us = Object.entries(STATES).find(([, n]) => n === name);
  if (us) return us[0];
  const ca = Object.entries(PROVINCES).find(([, n]) => new RegExp(`^${n}$`, "i").test(name));
  return ca ? ca[0] : "";
}
