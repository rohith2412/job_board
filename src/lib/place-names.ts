// Some companies (Stripe, for one) write places as office codes: "US-San Francisco", "US-REM, CHI, ATL",
// "CA-Toronto", "SF-HQ, Chicago, New York, US-Remote". This turns those into "San Francisco, CA",
// "Remote, US; Chicago, IL; Atlanta, GA", "Toronto, ON". Other places are left as they are.

export const CITIES: Record<string, string> = {
  "san francisco": "San Francisco, CA",
  "south san francisco": "South San Francisco, CA",
  sf: "San Francisco, CA",
  "new york": "New York, NY",
  "new york city": "New York, NY",
  nyc: "New York, NY",
  ny: "New York, NY",
  chicago: "Chicago, IL",
  chi: "Chicago, IL",
  atlanta: "Atlanta, GA",
  atl: "Atlanta, GA",
  seattle: "Seattle, WA",
  sea: "Seattle, WA",
  "los angeles": "Los Angeles, CA",
  la: "Los Angeles, CA",
  austin: "Austin, TX",
  boston: "Boston, MA",
  denver: "Denver, CO",
  dallas: "Dallas, TX",
  houston: "Houston, TX",
  miami: "Miami, FL",
  "washington dc": "Washington, DC",
  "washington, dc": "Washington, DC",
  "washington d.c.": "Washington, DC",
  dc: "Washington, DC",
  "palo alto": "Palo Alto, CA",
  "mountain view": "Mountain View, CA",
  "menlo park": "Menlo Park, CA",
  "san jose": "San Jose, CA",
  "san diego": "San Diego, CA",
  sunnyvale: "Sunnyvale, CA",
  "santa clara": "Santa Clara, CA",
  "san francisco bay area": "San Francisco Bay Area, CA",
  "bay area": "San Francisco Bay Area, CA",
  "san mateo": "San Mateo, CA",
  oakland: "Oakland, CA",
  redmond: "Redmond, WA",
  bellevue: "Bellevue, WA",
  portland: "Portland, OR",
  phoenix: "Phoenix, AZ",
  "salt lake city": "Salt Lake City, UT",
  pittsburgh: "Pittsburgh, PA",
  philadelphia: "Philadelphia, PA",
  minneapolis: "Minneapolis, MN",
  detroit: "Detroit, MI",
  nashville: "Nashville, TN",
  raleigh: "Raleigh, NC",
  toronto: "Toronto, ON",
  vancouver: "Vancouver, BC",
  montreal: "Montreal, QC",
  ottawa: "Ottawa, ON",
  mississauga: "Mississauga, ON",
  waterloo: "Waterloo, ON",
  calgary: "Calgary, AB",
};

const US_CODE = /^(?:US|USA)\s*-\s*(\S.*)$/;
const CA_CODE = /^(?:CA|CAN)\s*-\s*(\S.*)$/;

export function prettyLocation(label: string): string {
  if (!label) return label;
  // Some boards add the map coordinates: "Hingham, MA 02018; 42.1851; -70.8929".
  label = label.replace(/\s*;\s*-?\d{1,3}\.\d+(?=\s*(?:;|$))/g, "");
  const parts = label
    .split(/\s*[,;]\s*|\s+or\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  // Only office-code labels: some part starts with "US-", or the label starts with "CA-". ("San Diego, CA - Remote"
  // is a normal label and stays.)
  const coded = parts.some((p) => US_CODE.test(p)) || CA_CODE.test(parts[0] ?? "");
  if (!coded) return label;
  let country = CA_CODE.test(parts[0]) ? "Canada" : "US";
  const out: string[] = [];
  for (const raw of parts) {
    let p = raw;
    const us = p.match(US_CODE);
    const ca = p.match(CA_CODE);
    if (us) [country, p] = ["US", us[1]];
    else if (ca) [country, p] = ["Canada", ca[1]];
    p = p.replace(/-HQ$/i, "").trim();
    // "US-CA-Menlo Park": a state or province code, then the city.
    const state = p.match(/^([A-Z]{2})\s*-\s*(\S.*)$/);
    if (state) p = CITIES[state[2].toLowerCase()] ?? `${state[2].trim()}, ${state[1]}`;
    const nice = /\b(?:rem|remote)\b/i.test(p.replace(/-/g, " ")) ? `Remote, ${country}` : (CITIES[p.toLowerCase()] ?? p);
    if (!out.includes(nice)) out.push(nice);
  }
  return out.join("; ");
}
