import FIXES from "./industry-fixes.json" with { type: "json" };

// Which industry a company is in, from words it uses about itself: its name, its home page's title and description, how
// its job posts start, and the jobs it offers. Rules only, so it's the same every time and costs nothing. "Not sure"
// when nothing stands out: a wrong label is worse than none.

const RULES = {
  "Health & wellness": /\b(?:health ?care|healthcare|hospitals?|clinics?|clinical care|patients?|nurs(?:es?|ing)|dental|dentist\w*|medical (?:group|center|centre|practice|device)s?|medtech|home health|hospice|behaviou?ral health|mental health|telehealth|physicians?|therap(?:y|ists?)|caregivers?|senior (?:living|care)|veterinar\w+|\w*pflege\w*|klinik\w*|krankenhaus|zorg\w*|\w*arzt|zahn\w+|patiënt\w*|kliniek\w*)\b/gi,
  "Biotech & pharma": /\b(?:biotech\w*|biopharma\w*|pharma\w*|therapeutics|drug (?:discovery|development)|clinical[- ]stage|clinical trials?|genom\w+|cell therapy|oncology|life sciences?|biologics|vaccines?|biosciences?)\b/gi,
  "Finance & insurance": /\b(?:fintech|banks?|banking|payments?|insur(?:ance|tech|er|ers)|lending|loans?|mortgages?|credit (?:cards?|union)|invest(?:ment|ments|ing|ors?)|wealth|asset management|hedge fund|trading|crypto\w*|blockchain|financial (?:services|technology|institutions?|platform|infrastructure)|accounting firm|tax (?:advis\w+|firm|services)|payroll|treasury|versicherung\w*|steuerberat\w*|steuerfach\w*)\b/gi,
  Education: /\b(?:schools?|education\w*|universit(?:y|ies)|colleges?|students?|teachers?|tutor\w*|learners?|edtech|k-?12|curriculum|childcare|kindergart\w+|preschool|hochschule\w*|enseignement supérieur|nurseries|day nursery)\b/gi,
  "Energy & environment": /\b(?:renewables?|solar|wind (?:energy|farm|power)|batter(?:y|ies)|geothermal|fusion|nuclear|energy (?:storage|company|transition|efficiency)|clean ?(?:energy|tech)|climate|decarboni\w+|carbon|oil (?:and|&) gas|utilit(?:y|ies)|power grid|electric grid|recycling|waste|water treatment|photovoltaik|energiewende)\b/gi,
  "Aerospace & defense": /\b(?:aerospace|defen[cs]e|space(?:craft|flight)?|satellites?|rockets?|launch vehicles?|national security|military|warfighters?|drones?|unmanned|aircraft|aviation|dod|intelligence community|hypersonic)\b/gi,
  "Transport & automotive": /\b(?:logistics|freight|shipping|trucking|supply chain|warehous\w+|fleets?|automotive|vehicles?|autohaus|kfz|autonomous (?:driving|vehicles?|trucks?)|mobility|deliver(?:y|ies) (?:network|service|platform)|rail(?:way|road)?|couriers?|charging network)\b/gi,
  "Travel & hospitality": /\b(?:travel\w*|hotels?|hospitality|resorts?|airlines?|tourism|vacations?|campervans?|motorhomes?|restaurants?|cafes?|coffee shops?|bars?|chefs?|cooks?|baristas?|servers|bartenders?|gastronom\w+|reisen|reisebüro)\b/gi,
  "Food & drink": /\b(?:foods?|beverages?|grocer\w+|snacks?|bakery|brewery|coffee|meals?|nutrition|farm\w*|agricultur\w+|agtech|crops?)\b/gi,
  "Retail & consumer": /\b(?:retail\w*|e-?commerce|fashion|apparel|clothing|beauty|cosmetics|skincare|jewel\w+|consumer (?:goods|products|brand)|shoppers?|stores?|boutiques?|furniture|toys?|footwear|direct[- ]to[- ]consumer|dtc|cpg)\b/gi,
  "Media, arts & games": /\b(?:games?|gaming|game studio|esports|music|films?|movies?|television|streaming|entertainment|publish(?:er|ing)|newsroom|journalis\w+|magazine|podcasts?|broadcast\w*|animation|museums?|sports?|events? company|theat(?:er|re)|art gallery|\w*theater)\b/gi,
  "Marketing & advertising": /\b(?:advertis\w+|marketing (?:agency|services|company|platform)|ad ?tech|adtech|creative agency|digital agency|branding|media agency|public relations|pr agency|influencer\w*|performance marketing)\b/gi,
  "Construction & trades": /\b(?:construction|contractors?|roofing|plumb\w+|hvac|electrical contract\w+|home (?:improvement|services|remodel\w*)|remodel\w+|landscap\w+|civil engineering|architect(?:s|ure firm)|builders?|carpent\w+|painting|pest control|flooring|baustelle\w*|handwerk\w*|\w*bauingenieur\w*|bouw\w*|tiefbau\w*|hochbau\w*|architekt\w*)\b/gi,
  "Manufacturing & hardware": /\b(?:manufactur\w+|factor(?:y|ies)|industrial (?:automation|equipment|machinery)|robot(?:s|ics)?|semiconductors?|chips?|electronics|machin(?:ery|ing|ists?)|cnc|sensors?|photonics|lasers?|materials|3d printing|maschinenbau|produktion)\b/gi,
  "Real estate": /\b(?:real estate|property (?:management|managers?|technology)|proptech|apartments?|multifamily|leasing|tenants?|landlords?|homebuy\w+|immobilien\w*|coworking)\b/gi,
  "Legal & consulting": /\b(?:law firm|legal (?:services|tech)|attorneys?|lawyers?|paralegals?|litigation|consult(?:ing|ancy)(?: firm| services| company)?|advisory firm|professional services|government contractor)\b/gi,
  "Staffing & HR": /\b(?:staffing|recruitment (?:agency|firm|company)|recruiting (?:agency|firm|company)|recruiter\w*|talent (?:agency|marketplace|solutions)|outsourc\w+|virtual assistants?|personaldienst\w+|zeitarbeit|headhunt\w+)\b/gi,
  "Nonprofit & government": /\b(?:non-?profits?|not-for-profit|charit(?:y|ies|able)|foundation|501\(c\)|ngo|advocacy|philanthrop\w+|humanitarian|community services|human services|public sector agency|social services|stiftung|gemeente|vereniging|charity)\b/gi,
  "Facility & security services": /\b(?:facility (?:services|management|maintenance)|cleaning services|janitorial|security (?:guards?|officers?)|guard services|private security|patrol)\b/gi,
  "Software & IT": /\b(?:software|saas|cloud|platform|developers?|apis?|open[- ]source|cyber ?security|data (?:platform|infrastructure)|artificial intelligence|\bai\b|machine learning|devops|it services|managed services|enterprise|automation|infrastructure|app|telecom\w*|network(?:ing)?)\b/gi,
};
// "Software" words are on nearly every company's page: they only decide when no trade stands out.
const COMMON = "Software & IT";

const distinct = (text, re) => new Set([...String(text ?? "").matchAll(re)].map((m) => m[0].toLowerCase())).size;

/** @param {{ name?: string, home?: string, posts?: string[], titles?: string[] }} company */
export function industryOf({ name = "", home = "", posts = [], titles = [] }) {
  // Companies checked by hand, where the rules were wrong or unsure.
  if (FIXES[name]) return { industry: FIXES[name], sure: true };
  const score = {};
  for (const [k, re] of Object.entries(RULES)) {
    let s = 4 * distinct(name.replace(/([a-z])([A-Z])/g, "$1 $2"), re) + 3 * Math.min(distinct(home, re), 3);
    s += 1.5 * Math.min(distinct(posts.join(" "), re), 4);
    if (titles.length) s += 5 * (titles.filter((t) => t.match(re)).length / titles.length);
    score[k] = k === COMMON ? s * 0.55 : s;
  }
  const [first, second] = Object.entries(score).sort((a, b) => b[1] - a[1]);
  if (first[1] < 1.6) return { industry: "Not sure", sure: false };
  return { industry: first[0], sure: first[1] >= 3 && first[1] - second[1] >= 1.5 };
}

// What a home page says it is: its title and description.
export function homeWords(html) {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]).filter((t) => /(?:name|property)\s*=\s*["'](?:description|og:description|keywords)["']/i.test(t)).map((t) => t.match(/content\s*=\s*"([^"]*)"/i)?.[1] ?? t.match(/content\s*=\s*'([^']*)'/i)?.[1] ?? "");
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, " ") ?? "";
  return [title, ...new Set(metas), h1].join(" . ").replace(/&amp;/g, "&").replace(/&#0?39;|&#x27;/g, "'").replace(/\s+/g, " ").slice(0, 900);
}
