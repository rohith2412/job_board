// Finds someone's details in the words of their resume. It only picks what it's sure of, mostly from the lines above the
// first section; the person checks them before saving.
const US = "AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming";
const CANADA = "AB Alberta,BC British Columbia,MB Manitoba,NB New Brunswick,NL Newfoundland and Labrador,NS Nova Scotia,NT Northwest Territories,NU Nunavut,ON Ontario,PE Prince Edward Island,QC Quebec,SK Saskatchewan,YT Yukon";
const REGIONS = new Map(
  [[US, "United States"], [CANADA, "Canada"]].flatMap(([list, country]) =>
    list.split(",").flatMap((r) => {
      const name = r.slice(3);
      return [[r.slice(0, 2).toLowerCase(), [name, country]], [name.toLowerCase(), [name, country]]];
    }),
  ),
);
const COUNTRIES = new Map(
  "United States,Canada,India,United Kingdom,Australia,Germany,France,Ireland,Netherlands,Spain,Italy,Portugal,Poland,Sweden,Norway,Denmark,Finland,Switzerland,Austria,Belgium,Singapore,Japan,China,Hong Kong,Taiwan,South Korea,Philippines,Indonesia,Malaysia,Vietnam,Thailand,Pakistan,Bangladesh,Sri Lanka,Nepal,United Arab Emirates,Saudi Arabia,Israel,Turkey,Egypt,Nigeria,Kenya,Ghana,South Africa,Brazil,Mexico,Argentina,Colombia,Chile,Peru,New Zealand,Romania,Ukraine,Greece,Hungary"
    .split(",").map((c) => [c.toLowerCase(), c]).concat([["usa", "United States"], ["us", "United States"], ["u.s.", "United States"], ["uk", "United Kingdom"], ["england", "United Kingdom"], ["uae", "United Arab Emirates"]]),
);

const SECTION = /^(professional |work |relevant |technical |core |career )?(summary|profile|objective|about( me)?|experience|employment( history)?|education|skills|projects|certifications?|awards|publications|history|competencies)\s*:?$/i;
const NOT_NAME = /\b(resume|résumé|curriculum|vitae|cv|engineer|developer|manager|designer|analyst|student|intern|consultant|scientist|director|specialist|page|address|phone|email|university|college)\b/i;

// "JANE DOE" to "Jane Doe"; a name already in mixed case stays as they write it.
const nameCase = (name) => (name === name.toUpperCase() ? name.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase()) : name);

function findPlace(parts) {
  for (const part of parts) {
    const bits = part.replace(/^(address|location|based in)\s*:?\s*/i, "").split(",").map((b) => b.trim()).filter(Boolean);
    if (bits.length < 2) continue;
    // A street or a postcode can sit around the city.
    const last = bits.at(-1).replace(/\s+(\d{5}(-\d{4})?|[a-z]\d[a-z] ?\d[a-z]\d)$/i, "");
    const country = COUNTRIES.get(last.toLowerCase());
    const before = (country ? bits.slice(0, -1) : [...bits.slice(0, -1), last]).map((b) => b.replace(/\s+(\d{5}(-\d{4})?|[a-z]\d[a-z] ?\d[a-z]\d)$/i, ""));
    const region = before.length > 1 ? REGIONS.get(before.at(-1).toLowerCase()) : null;
    const isCity = (city) => city && /^[\p{L} .'’-]{2,40}$/u.test(city);
    if (region && (!country || country === region[1]) && isCity(before.at(-2))) return `${before.at(-2)}, ${region[0]}, ${region[1]}`;
    if (!country) continue;
    const tail = before.slice(-2);
    if (tail.length && tail.every(isCity)) return [...tail, country].join(", ");
  }
  return "";
}

// `lines` are the resume's lines, with " | " where a line has a wide gap. `links` are the addresses behind its links.
export function findDetails(lines, links = []) {
  const all = lines.map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const section = all.findIndex((l) => SECTION.test(l));
  const top = all.slice(0, section > 0 ? Math.min(section, 15) : 12);
  const parts = top.flatMap((l) => l.split(/\s*[|•·●◆⋄∙]\s*|\s{3,}| [–—] /)).map((p) => p.trim()).filter(Boolean);
  const text = all.join("\n");
  const head = top.join("\n");

  const email = (links.find((l) => /^mailto:/i.test(l))?.slice(7).split("?")[0] || head.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0] || text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0]) ?? "";
  const phone = parts.map((p) => p.match(/(?:\+|\b|\()\d[\d\s().-]{7,18}\d\b/)?.[0].trim()).find((p) => p && /^\d{10,15}$/.test(p.replace(/\D/g, "")) && !/\b(19|20)\d\d\s*[-–]\s*(19|20)\d\d\b/.test(p)) ?? "";

  const addresses = [...links.filter((l) => /^https?:/i.test(l)), ...(head.match(/\b(?:https?:\/\/)?(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s|,;)]*)?/gi) ?? [])];
  const full = (url) => (url ? (/^https?:/i.test(url) ? url : `https://${url}`).replace(/[.,;)]+$/, "") : "");
  const linkedin = full(addresses.find((a) => /linkedin\.com\/in\/[^/\s]+/i.test(a)) ?? text.match(/(www\.)?linkedin\.com\/in\/[\w%-]+/i)?.[0]);
  // Their own page, not one of their projects.
  const github = full(addresses.find((a) => /github\.com\/[\w-]+\/?$/i.test(a)));
  // Only an address written out at the top: links further down go to employers and projects.
  const mine = top.join("\n").replace(/[\w.+-]+@[\w.-]+/g, " ");
  const website = full((mine.match(/\b(?:https?:\/\/)?(?:www\.)?(?:[a-z0-9-]+\.)+(?:com|dev|me|io|net|org|ca|in|co|ai|app|tech|design|xyz|site|page)\b(?:\/[^\s|,;)]*)?/gi) ?? []).find((a) => !/linkedin\.|github\.com|gitlab\.com|leetcode|twitter|x\.com|facebook|instagram|medium\.com/i.test(a)));

  const name = parts.slice(0, 6).find((p) => /^\p{L}[\p{L}'’.-]*( \p{L}[\p{L}'’.-]*){1,3}$/u.test(p) && p.length <= 40 && !NOT_NAME.test(p) && !SECTION.test(p) && !COUNTRIES.has(p.toLowerCase()) && !REGIONS.has(p.toLowerCase())) ?? "";
  const [firstName = "", ...rest] = nameCase(name).split(" ").filter(Boolean);

  return Object.fromEntries(Object.entries({ firstName, lastName: rest.join(" "), email, phone, location: findPlace(parts), linkedin, github, website }).filter(([, value]) => value));
}

// "Toronto, ON" in full, the way companies' lists of places have it. Anything else stays as they wrote it.
export const fullPlace = (place) => findPlace([place]) || place;
