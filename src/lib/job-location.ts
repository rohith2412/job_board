// Turns free-form job location strings ("Toronto, ON or Vancouver, BC (Hybrid)", "Remote (US & Canada)")
// into the places and countries Google for Jobs structured data expects.

const CA_PROVINCE_CODES = new Set(["ON", "BC", "QC", "AB", "MB", "SK", "NB", "NS", "PE", "NL", "YT", "NT", "NU"]);
const CA_PROVINCE_NAMES =
  /\b(alberta|british columbia|manitoba|new brunswick|newfoundland|nova scotia|ontario|prince edward island|qu[eé]bec|saskatchewan|yukon|northwest territories|nunavut)\b/i;
const US_MENTION = /\b(us|usa|u\.s\.|united states)\b/i;

export type JobPlace = { locality: string; region: string; country: "US" | "CA" };

export type ParsedJobLocation = {
  places: JobPlace[];
  remote: boolean;
  remoteCountries: ("US" | "CA")[];
};

function isCanadian(text: string, region: string) {
  return /canada/i.test(text) || CA_PROVINCE_CODES.has(region.toUpperCase()) || CA_PROVINCE_NAMES.test(region);
}

export function parseJobLocation(location: string | undefined): ParsedJobLocation {
  const raw = (location ?? "").trim();
  const remote = /\bremote\b/i.test(raw);
  const notes = [...raw.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]).join(" ");
  const withoutNotes = raw.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();

  const places = withoutNotes
    .split(/\s+or\s+|;|\s·\s|\s\|\s/i)
    .map((part) => part.trim())
    .filter((part) => part && !/^remote$/i.test(part))
    .map((part): JobPlace => {
      const [locality = "", region = ""] = part.split(",").map((s) => s.trim());
      return { locality, region, country: isCanadian(part, region) ? "CA" : "US" };
    })
    .filter((place) => place.locality);

  const remoteCountries: ("US" | "CA")[] = [];
  if (remote) {
    const scope = `${notes} ${withoutNotes}`;
    if (US_MENTION.test(scope)) remoteCountries.push("US");
    if (/canada/i.test(scope) || CA_PROVINCE_NAMES.test(scope)) remoteCountries.push("CA");
    if (remoteCountries.length === 0) remoteCountries.push(...new Set(places.map((p) => p.country)));
    if (remoteCountries.length === 0) remoteCountries.push("US");
  }

  return { places, remote, remoteCountries };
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
// Names match in any case; state codes and "US" only in capitals, so words like "or" and "us" don't count.
const US_NAMES = new RegExp(`\\b(united states|usa|u\\.s\\.|d\\.c\\.|${US_STATE_NAMES})\\b`, "i");
const US_CODES = new RegExp(`(^|[\\s,(])(US|${US_STATE_CODES})\\b`);
const CANADA_PATTERN = new RegExp(
  `\\bcanada\\b|,\\s*(${[...CA_PROVINCE_CODES].join("|")})\\b|${CA_PROVINCE_NAMES.source}|` +
    "\\b(toronto|montr[eé]al|kanata|markham|mississauga|laval|thornhill|dorval|saint-laurent|regina|calgary|ottawa|waterloo|edmonton|winnipeg)\\b",
  "i"
);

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
