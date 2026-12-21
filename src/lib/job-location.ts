// Turns free-form job location strings ("Toronto, ON or Vancouver, BC (Hybrid)", "Remote (US & Canada)")
// into the places and countries Google for Jobs structured data expects.

import { CITIES } from "./place-names";
import { countriesByCity, countriesNamed, countryByCode, COUNTRIES, titleCase } from "./world-countries";

const CA_PROVINCE_CODES = new Set(["ON", "BC", "QC", "AB", "MB", "SK", "NB", "NS", "PE", "NL", "YT", "NT", "NU"]);
const CA_PROVINCE_NAMES =
  /\b(alberta|british columbia|manitoba|new brunswick|newfoundland|nova scotia|ontario|prince edward island|qu[eé]bec|saskatchewan|yukon|northwest territories|nunavut)\b/i;
const US_MENTION = /\b(us|usa|u\.s\.|united states)\b/i;

export type JobPlace = { locality: string; region: string; country: "US" | "CA" };

// A place outside the US and Canada: a city when the label names one ("Berlin, Germany" → Berlin), and the country's
// two-letter code ("DE").
export type AbroadPlace = { locality: string; country: string };

export type ParsedJobLocation = {
  places: JobPlace[];
  // Places in other countries ("London, UK", "Bengaluru").
  abroad: AbroadPlace[];
  remote: boolean;
  // Two-letter codes of the countries a remote job is open in ("US", "CA", "GB").
  remoteCountries: string[];
  // Countries named with no city ("United States", "Canada - Remote"), for jobs that give nothing more exact.
  countries: ("US" | "CA")[];
};

// A place abroad from one part of a label: the country it names, or failing that the one its city is in, and the city.
// Nothing when it names two countries or none: a guess is worse than a gap in what Google is told.
function abroadFrom(part: string): AbroadPlace | null {
  const text = part.replace(/\b(remote|hybrid|on-?site|office|hq|headquarters)\b/gi, " ");
  const named = countriesNamed(text);
  const byCity = countriesByCity(text);
  if (named.length > 1) return null;
  const country = named[0] ?? (byCity.length === 1 ? byCity[0].country : undefined);
  if (!country) return null;
  const city = byCity.find((c) => c.country === country)?.city;
  // The first piece that isn't the country itself: "Berlin" in "Berlin, Germany", "Germany - Berlin" or "Berlin, BE, DE".
  const words = new Set([...country.words, country.name.toLowerCase(), country.code.toLowerCase()]);
  const piece = text
    .split(/,|\s[-–|]\s|\//)
    .map((s) => s.trim())
    .find((s) => s && !words.has(s.toLowerCase()) && /^\p{L}[\p{L}\s.'’-]{1,40}$/u.test(s) && !/^[A-Z]{2,3}$/.test(s));
  const locality = city ? titleCase(city.toLowerCase()) : piece && !countriesNamed(piece).length ? piece : "";
  return { locality, country: country.code };
}

function isCanadian(text: string, region: string) {
  return /canada/i.test(text) || CA_PROVINCE_CODES.has(region.toUpperCase()) || CA_PROVINCE_NAMES.test(region);
}

const COUNTRY_WORDS: Record<string, "US" | "CA"> = {
  "united states": "US", "united states of america": "US", us: "US", usa: "US", "u.s.": "US", "u.s.a.": "US", america: "US",
  canada: "CA", can: "CA",
};
const countryOf = (text: string) => COUNTRY_WORDS[text.trim().toLowerCase()];
const isRegion = (text: string) => {
  const t = text.trim();
  return CA_PROVINCE_CODES.has(t) || US_STATE_SET.has(t) || REGION_NAME.test(t);
};

// A known city named anywhere in a label ("Hybrid - Denver", "San Francisco Hub"), as "Denver, CO". Short names ("LA",
// "DC") only count as the whole label: inside one they are usually something else.
const KNOWN_CITIES = new RegExp(`(?<![a-z])(${Object.keys(CITIES).filter((c) => c.length > 4).sort((a, b) => b.length - a.length).join("|").replace(/\./g, "\\.")})(?![a-z])`);
function knownCity(text: string): string | undefined {
  const t = text.toLowerCase();
  return CITIES[t] ?? CITIES[t.match(KNOWN_CITIES)?.[1] ?? ""];
}

// One place from a location: "San Francisco Office" → San Francisco, CA; "Canada - Toronto" → Toronto, ON;
// "Boston - Massachusetts" → Boston, Massachusetts; "319 N Bernardo Ave, Mountain View, CA 94043" → Mountain View, CA;
// "Remote - US" or "United States" → only the country. Nothing for anywhere outside the US and Canada, or for a name
// that could be anywhere: these go to Google as the job's address, so a guess is worse than a gap.
function placeFrom(part: string): { place?: JobPlace; country?: "US" | "CA" } {
  if (ABROAD_CODED.test(part)) return {};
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
    else if (isRegion(a)) p = `${b}, ${a}`;
  }
  const segments: string[] = [];
  for (const raw of p.split(",")) {
    // "TX - Headquarters", "IL 60607", "MA USA", "D.C."
    let seg = raw.replace(/\s+-\s+.*$/, (rest) => (isRegion(raw.trim().split(/\s+-\s+/)[0]) ? "" : rest)).replace(/\s+(\d{5}(-\d{4})?|[A-Z]\d[A-Z] ?\d[A-Z]\d)$/, "").trim();
    const named = seg.match(/^(.+?)\s+(USA?|United States|Canada)$/i);
    if (named && isRegion(named[1])) [seg, country] = [named[1], countryOf(named[2])];
    if (/^D\.C\.?$/i.test(seg)) seg = "DC";
    if (countryOf(seg)) country ??= countryOf(seg);
    else if (seg) segments.push(seg);
  }
  if (!segments.length) return country ? { country } : {};
  const last = segments[segments.length - 1];
  if (!country && !isRegion(last) && last.replace(ELSEWHERE, "").trim() === "") return {};

  const at = segments.findIndex((seg, i) => i > 0 && isRegion(seg));
  let locality = "", region = "";
  // "CA, OR" is two states, not a city.
  if (at > 0) [locality, region] = [/^[A-Z]{2}$/.test(segments[at - 1]) && isRegion(segments[at - 1]) ? "" : segments[at - 1], segments[at]];
  // "California, Santa Clara"
  else if (segments.length > 1 && isRegion(segments[0])) [region, locality] = segments;
  else [locality] = segments;
  // "Olathe KS"
  const tail = !region && locality.match(/^(.+?)\s+([A-Z]{2})$/);
  if (tail && US_STATE_SET.has(tail[2]) && !/^US$/.test(tail[1])) [, locality, region] = tail;
  // "Toronto, CA" is Canada's CA, not California's.
  if (region === "CA" && /, (ON|BC|QC|AB)$/.test(CITIES[locality.toLowerCase()] ?? "")) region = "";
  if (region) return { place: { locality, region, country: country ?? (isCanadian(part, region) ? "CA" : "US") } };

  // A city the label gives no state for. Companies write "New York" for the city, not the state.
  const known = ELSEWHERE.test(part) && !country ? undefined : knownCity(segments.join(" , "));
  if (known) {
    [locality, region] = known.split(",").map((s) => s.trim());
    return { place: { locality, region, country: isCanadian("", region) ? "CA" : "US" } };
  }
  // A state or province alone ("California", "Ontario"); "CA" alone could be California or Canada, so it isn't a place.
  if (segments.length === 1 && locality !== "CA" && isRegion(locality)) return { place: { locality: "", region: locality, country: country ?? (isCanadian(part, locality) ? "CA" : "US") } };
  const [named] = jobCountries(part);
  country ??= named === "Canada" ? "CA" : named === "United States" ? "US" : undefined;
  return country ? { country } : {};
}

export function parseJobLocation(location: string | undefined): ParsedJobLocation {
  const raw = (location ?? "").trim();
  const remote = /\bremote\b/i.test(raw);
  const notes = [...raw.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]).join(" ");
  const withoutNotes = raw.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();

  const parts = withoutNotes
    .split(/\s+or\s+|;|\s[·•|/]\s/i)
    .map((part) => part.trim())
    .filter((part) => part && !/^remote$/i.test(part));
  const found = parts.map(placeFrom);
  const places = found.flatMap((f) => (f.place ? [f.place] : []));
  const countries = [...new Set(found.flatMap((f) => (f.country && !f.place ? [f.country] : [])))];
  const abroad: AbroadPlace[] = [];
  parts.forEach((part, i) => {
    if (found[i].place || found[i].country) return;
    const a = abroadFrom(part);
    if (a && !abroad.some((b) => b.country === a.country && b.locality === a.locality)) abroad.push(a);
  });

  const remoteCountries: string[] = [];
  if (remote) {
    const scope = `${notes} ${withoutNotes}`;
    if (US_MENTION.test(scope)) remoteCountries.push("US");
    if (/canada/i.test(scope) || CA_PROVINCE_NAMES.test(scope)) remoteCountries.push("CA");
    if (remoteCountries.length === 0) remoteCountries.push(...new Set([...places.map((p) => p.country), ...countries]));
    if (remoteCountries.length === 0) remoteCountries.push(...new Set([...abroad.map((a) => a.country), ...countriesNamed(scope).map((c) => c.code)]));
    if (remoteCountries.length === 0 && !ELSEWHERE.test(raw)) remoteCountries.push("US");
  }

  return { places, abroad, remote, remoteCountries, countries };
}

const CURRENCY_CODES = new RegExp(`\\b(${[...new Set(COUNTRIES.map((c) => c.currency))].join("|")})\\b`);
const CURRENCY_SIGNS: [RegExp, string][] = [[/£/, "GBP"], [/€/, "EUR"], [/₹/, "INR"], [/¥/, "JPY"], [/₩/, "KRW"], [/A\$/, "AUD"], [/S\$/, "SGD"], [/NZ\$/, "NZD"], [/R\$/, "BRL"], [/zł/, "PLN"]];

// Currency for structured data: explicit in the salary text, otherwise inferred from where the job is.
export function salaryCurrency(salary: string, parsed: ParsedJobLocation): string {
  if (/\bCAD\b|CA?\$/.test(salary)) return "CAD";
  if (/\bUSD\b|US\$/.test(salary)) return "USD";
  const code = salary.match(CURRENCY_CODES)?.[1] ?? CURRENCY_SIGNS.find(([re]) => re.test(salary))?.[1];
  if (code) return code;
  const countries = new Set([...parsed.places.map((p) => p.country), ...parsed.abroad.map((a) => a.country), ...parsed.remoteCountries]);
  if (countries.size === 1) {
    const [only] = countries;
    if (only === "CA") return "CAD";
    if (only !== "US") return countryByCode(only)?.currency ?? "USD";
  }
  return "USD";
}

const US_STATE_CODES =
  "AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC";
const US_STATE_NAMES =
  "alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming";
const US_STATE_SET = new Set(US_STATE_CODES.split("|"));
const REGION_NAME = new RegExp(`^(${US_STATE_NAMES}|district of columbia|${CA_PROVINCE_NAMES.source})$`, "i");
// Cities abroad whose country or province code is also a state's: "Berlin, DE", "Jaipur, IN", "Hilversum, NH".
const ABROAD = /\b(berlin|munich|m[üu]nchen|hamburg|frankfurt|cologne|k[öo]ln|d[üu]sseldorf|stuttgart|india|bangalore|bengaluru|hyderabad|pune|mumbai|jaipur|chennai|gurgaon|gurugram|noida|delhi|kolkata|hilversum|amsterdam|haarlem)\b/i;
const ABROAD_CODED = new RegExp(`${ABROAD.source},\\s*(DE|IN|NH)\\b|\\b(DE|IN)\\s*[-–]\\s*${ABROAD.source}`, "i");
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
  const text = (location ?? "").replace(ABROAD_CODED, "");
  const countries: string[] = [];
  const canada = CANADA_PATTERN.test(text) || /\bCAN\b/.test(text);
  const us = US_NAMES.test(text) || US_CODES.test(text);
  if (us) countries.push("United States");
  if (canada) countries.push("Canada");
  // Everywhere else: countries named outright, and ones a city points at when the label names no state or province
  // ("Berlin" yes; "London, ON" and "Paris, TX" are Canada and the US).
  const named = countriesNamed(text);
  const world = [...named, ...(us || canada ? [] : countriesByCity(text).map((c) => c.country))];
  if (countries.length === 0 && named.length === 0 && !/\b(emea|apac|latam)\b/i.test(text)) {
    if (US_CITIES.test(text)) countries.push("United States");
    if (CA_CITIES.test(text)) countries.push("Canada");
  }
  for (const c of world) if (!countries.includes(c.name)) countries.push(c.name);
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
  const r = region.trim().replace(/^D\.C\.?$/i, "DC");
  if (US_STATE_SET.has(r.toUpperCase()) || CA_PROVINCE_CODES.has(r.toUpperCase())) return r.toUpperCase();
  const name = r.toLowerCase();
  const us = Object.entries(STATES).find(([, n]) => n === name);
  if (us) return us[0];
  const ca = Object.entries(PROVINCES).find(([, n]) => new RegExp(`^${n}$`, "i").test(name));
  return ca ? ca[0] : "";
}
