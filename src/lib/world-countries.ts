// Countries outside the US and Canada, for jobs from every country: how companies write them ("Germany", "DE",
// "Deutschland"), their best-known job cities ("Berlin", "Munich"), and their currency. The US and Canada, with their
// states, provinces and cities, are handled in job-location.ts.
//
// Left out on purpose: names that are also US places or common words ("Georgia", "Jordan", "Lebanon", "Jamaica"),
// and cities that share a name with a US or Canadian one where the North American one is as likely ("Cambridge",
// "Victoria", "Hamilton", "Kingston", "Richmond"). A US state or Canadian province in the same label always wins over
// a city name here ("London, ON", "Paris, TX", "Dublin, CA").

export type Country = { code: string; name: string; words: string[]; cities: string[]; currency: string };

export const COUNTRIES: Country[] = [
  { code: "GB", name: "United Kingdom", words: ["united kingdom", "uk", "u.k.", "great britain", "britain", "england", "scotland", "wales", "northern ireland", "gbr"], cities: ["london", "manchester", "edinburgh", "glasgow", "bristol", "leeds", "birmingham", "belfast", "oxford", "reading", "newcastle", "liverpool", "cardiff", "sheffield", "nottingham", "brighton", "milton keynes", "guildford"], currency: "GBP" },
  { code: "IE", name: "Ireland", words: ["ireland", "irl"], cities: ["dublin", "cork", "galway", "limerick"], currency: "EUR" },
  { code: "DE", name: "Germany", words: ["germany", "deutschland", "deu"], cities: ["berlin", "munich", "münchen", "munchen", "hamburg", "frankfurt", "cologne", "köln", "koln", "düsseldorf", "dusseldorf", "stuttgart", "leipzig", "karlsruhe", "nuremberg", "nürnberg"], currency: "EUR" },
  { code: "FR", name: "France", words: ["france", "fra"], cities: ["paris", "lyon", "marseille", "toulouse", "nantes", "bordeaux", "lille", "nice", "grenoble", "sophia antipolis"], currency: "EUR" },
  { code: "NL", name: "Netherlands", words: ["netherlands", "the netherlands", "nederland", "nld"], cities: ["amsterdam", "rotterdam", "utrecht", "the hague", "den haag", "eindhoven", "delft", "leiden", "hilversum", "haarlem"], currency: "EUR" },
  { code: "BE", name: "Belgium", words: ["belgium", "belgique", "belgië"], cities: ["brussels", "bruxelles", "antwerp", "ghent", "leuven"], currency: "EUR" },
  { code: "LU", name: "Luxembourg", words: ["luxembourg"], cities: [], currency: "EUR" },
  { code: "CH", name: "Switzerland", words: ["switzerland", "schweiz", "suisse", "che"], cities: ["zurich", "zürich", "geneva", "genève", "basel", "lausanne", "bern", "zug", "lugano"], currency: "CHF" },
  { code: "AT", name: "Austria", words: ["austria", "österreich", "aut"], cities: ["vienna", "wien", "graz", "linz", "salzburg", "innsbruck"], currency: "EUR" },
  { code: "ES", name: "Spain", words: ["spain", "españa", "espana", "esp"], cities: ["madrid", "barcelona", "valencia", "seville", "sevilla", "malaga", "málaga", "bilbao"], currency: "EUR" },
  { code: "PT", name: "Portugal", words: ["portugal", "prt"], cities: ["lisbon", "lisboa", "porto", "braga"], currency: "EUR" },
  { code: "IT", name: "Italy", words: ["italy", "italia", "ita"], cities: ["milan", "milano", "rome", "roma", "turin", "torino", "bologna", "florence", "naples"], currency: "EUR" },
  { code: "PL", name: "Poland", words: ["poland", "polska", "pol"], cities: ["warsaw", "warszawa", "krakow", "kraków", "wroclaw", "wrocław", "gdansk", "gdańsk", "poznan", "poznań", "lodz", "łódź", "katowice"], currency: "PLN" },
  { code: "CZ", name: "Czechia", words: ["czechia", "czech republic"], cities: ["prague", "praha", "brno", "ostrava"], currency: "CZK" },
  { code: "SK", name: "Slovakia", words: ["slovakia"], cities: ["bratislava", "kosice", "košice"], currency: "EUR" },
  { code: "HU", name: "Hungary", words: ["hungary", "magyarország"], cities: ["budapest", "debrecen"], currency: "HUF" },
  { code: "RO", name: "Romania", words: ["romania", "românia"], cities: ["bucharest", "bucurești", "cluj-napoca", "cluj", "iasi", "iași", "timisoara", "timișoara", "brasov", "brașov"], currency: "RON" },
  { code: "BG", name: "Bulgaria", words: ["bulgaria"], cities: ["sofia", "plovdiv", "varna"], currency: "BGN" },
  { code: "GR", name: "Greece", words: ["greece", "hellas"], cities: ["athens", "thessaloniki"], currency: "EUR" },
  { code: "HR", name: "Croatia", words: ["croatia", "hrvatska"], cities: ["zagreb", "split"], currency: "EUR" },
  { code: "SI", name: "Slovenia", words: ["slovenia"], cities: ["ljubljana"], currency: "EUR" },
  { code: "RS", name: "Serbia", words: ["serbia", "srbija"], cities: ["belgrade", "beograd", "novi sad"], currency: "RSD" },
  { code: "UA", name: "Ukraine", words: ["ukraine"], cities: ["kyiv", "kiev", "lviv", "kharkiv", "dnipro", "odesa", "odessa"], currency: "UAH" },
  { code: "EE", name: "Estonia", words: ["estonia", "eesti"], cities: ["tallinn", "tartu"], currency: "EUR" },
  { code: "LV", name: "Latvia", words: ["latvia"], cities: ["riga"], currency: "EUR" },
  { code: "LT", name: "Lithuania", words: ["lithuania", "lietuva"], cities: ["vilnius", "kaunas"], currency: "EUR" },
  { code: "SE", name: "Sweden", words: ["sweden", "sverige", "swe"], cities: ["stockholm", "gothenburg", "göteborg", "malmo", "malmö", "uppsala", "lund"], currency: "SEK" },
  { code: "NO", name: "Norway", words: ["norway", "norge"], cities: ["oslo", "bergen", "trondheim", "stavanger"], currency: "NOK" },
  { code: "DK", name: "Denmark", words: ["denmark", "danmark", "dnk"], cities: ["copenhagen", "københavn", "aarhus", "odense"], currency: "DKK" },
  { code: "FI", name: "Finland", words: ["finland", "suomi", "fin"], cities: ["helsinki", "espoo", "tampere", "oulu"], currency: "EUR" },
  { code: "IS", name: "Iceland", words: ["iceland"], cities: ["reykjavik", "reykjavík"], currency: "ISK" },
  { code: "CY", name: "Cyprus", words: ["cyprus"], cities: ["limassol", "nicosia"], currency: "EUR" },
  { code: "MT", name: "Malta", words: ["malta"], cities: ["valletta", "sliema"], currency: "EUR" },
  { code: "TR", name: "Turkey", words: ["turkey", "türkiye", "turkiye"], cities: ["istanbul", "ankara", "izmir"], currency: "TRY" },
  { code: "IL", name: "Israel", words: ["israel", "isr"], cities: ["tel aviv", "tel-aviv", "jerusalem", "haifa", "herzliya", "petah tikva", "ra'anana", "raanana"], currency: "ILS" },
  { code: "AE", name: "United Arab Emirates", words: ["united arab emirates", "uae", "u.a.e."], cities: ["dubai", "abu dhabi", "sharjah"], currency: "AED" },
  { code: "SA", name: "Saudi Arabia", words: ["saudi arabia", "ksa"], cities: ["riyadh", "jeddah", "dammam", "neom"], currency: "SAR" },
  { code: "QA", name: "Qatar", words: ["qatar"], cities: ["doha"], currency: "QAR" },
  { code: "EG", name: "Egypt", words: ["egypt"], cities: ["cairo", "alexandria"], currency: "EGP" },
  { code: "MA", name: "Morocco", words: ["morocco", "maroc"], cities: ["casablanca", "rabat", "marrakech"], currency: "MAD" },
  { code: "ZA", name: "South Africa", words: ["south africa", "zaf"], cities: ["johannesburg", "cape town", "durban", "pretoria"], currency: "ZAR" },
  { code: "NG", name: "Nigeria", words: ["nigeria"], cities: ["lagos", "abuja"], currency: "NGN" },
  { code: "KE", name: "Kenya", words: ["kenya"], cities: ["nairobi", "mombasa"], currency: "KES" },
  { code: "GH", name: "Ghana", words: ["ghana"], cities: ["accra"], currency: "GHS" },
  { code: "IN", name: "India", words: ["india", "ind"], cities: ["bangalore", "bengaluru", "hyderabad", "pune", "mumbai", "chennai", "gurgaon", "gurugram", "noida", "delhi", "new delhi", "kolkata", "ahmedabad", "jaipur", "kochi", "coimbatore", "thiruvananthapuram", "trivandrum", "chandigarh", "indore", "mysore", "mysuru"], currency: "INR" },
  { code: "PK", name: "Pakistan", words: ["pakistan"], cities: ["karachi", "lahore", "islamabad", "rawalpindi"], currency: "PKR" },
  { code: "BD", name: "Bangladesh", words: ["bangladesh"], cities: ["dhaka", "chittagong"], currency: "BDT" },
  { code: "LK", name: "Sri Lanka", words: ["sri lanka"], cities: ["colombo"], currency: "LKR" },
  { code: "NP", name: "Nepal", words: ["nepal"], cities: ["kathmandu"], currency: "NPR" },
  { code: "SG", name: "Singapore", words: ["singapore", "sgp"], cities: [], currency: "SGD" },
  { code: "MY", name: "Malaysia", words: ["malaysia"], cities: ["kuala lumpur", "penang", "cyberjaya", "johor bahru"], currency: "MYR" },
  { code: "ID", name: "Indonesia", words: ["indonesia"], cities: ["jakarta", "bandung", "surabaya", "bali"], currency: "IDR" },
  { code: "PH", name: "Philippines", words: ["philippines", "phl"], cities: ["manila", "makati", "taguig", "cebu", "quezon city", "pasig"], currency: "PHP" },
  { code: "VN", name: "Vietnam", words: ["vietnam", "viet nam"], cities: ["ho chi minh city", "ho chi minh", "hanoi", "ha noi", "da nang"], currency: "VND" },
  { code: "TH", name: "Thailand", words: ["thailand"], cities: ["bangkok", "chiang mai"], currency: "THB" },
  { code: "JP", name: "Japan", words: ["japan", "jpn"], cities: ["tokyo", "osaka", "kyoto", "yokohama", "fukuoka", "nagoya"], currency: "JPY" },
  { code: "KR", name: "South Korea", words: ["south korea", "korea", "republic of korea", "kor"], cities: ["seoul", "busan", "pangyo", "seongnam"], currency: "KRW" },
  { code: "CN", name: "China", words: ["china", "chn", "prc"], cities: ["beijing", "shanghai", "shenzhen", "guangzhou", "hangzhou", "chengdu", "suzhou", "nanjing", "wuhan", "xi'an"], currency: "CNY" },
  { code: "HK", name: "Hong Kong", words: ["hong kong", "hk"], cities: [], currency: "HKD" },
  { code: "TW", name: "Taiwan", words: ["taiwan", "twn"], cities: ["taipei", "hsinchu", "taichung", "kaohsiung"], currency: "TWD" },
  { code: "AU", name: "Australia", words: ["australia", "aus"], cities: ["sydney", "melbourne", "brisbane", "perth", "adelaide", "canberra", "gold coast"], currency: "AUD" },
  { code: "NZ", name: "New Zealand", words: ["new zealand", "nzl", "aotearoa"], cities: ["auckland", "wellington", "christchurch"], currency: "NZD" },
  { code: "MX", name: "Mexico", words: ["mexico", "méxico", "mex"], cities: ["mexico city", "ciudad de méxico", "cdmx", "guadalajara", "monterrey", "querétaro", "queretaro", "tijuana", "puebla", "mérida"], currency: "MXN" },
  { code: "BR", name: "Brazil", words: ["brazil", "brasil", "bra"], cities: ["são paulo", "sao paulo", "rio de janeiro", "belo horizonte", "curitiba", "porto alegre", "florianópolis", "florianopolis", "campinas", "recife", "brasília", "brasilia"], currency: "BRL" },
  { code: "AR", name: "Argentina", words: ["argentina", "arg"], cities: ["buenos aires", "córdoba", "cordoba", "rosario", "mendoza"], currency: "ARS" },
  { code: "CL", name: "Chile", words: ["chile"], cities: ["santiago"], currency: "CLP" },
  { code: "CO", name: "Colombia", words: ["colombia"], cities: ["bogotá", "bogota", "medellín", "medellin", "cali", "barranquilla"], currency: "COP" },
  { code: "PE", name: "Peru", words: ["peru", "perú"], cities: ["lima"], currency: "PEN" },
  { code: "UY", name: "Uruguay", words: ["uruguay"], cities: ["montevideo"], currency: "UYU" },
  { code: "CR", name: "Costa Rica", words: ["costa rica"], cities: [], currency: "CRC" },
  { code: "PA", name: "Panama", words: ["panama", "panamá"], cities: [], currency: "USD" },
  { code: "GT", name: "Guatemala", words: ["guatemala"], cities: [], currency: "GTQ" },
  { code: "DO", name: "Dominican Republic", words: ["dominican republic"], cities: ["santo domingo"], currency: "DOP" },
  { code: "PR", name: "Puerto Rico", words: ["puerto rico"], cities: ["san juan"], currency: "USD" },
];

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));
const BY_NAME = new Map(COUNTRIES.map((c) => [c.name.toLowerCase(), c]));
export const countryByCode = (code: string) => BY_CODE.get(code.toUpperCase());
export const countryByName = (name: string) => BY_NAME.get(name.trim().toLowerCase());

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Whole words only, any case, except two- and three-letter codes ("UK", "HK", "IND"), which count only in capitals so
// words like "ind" in "Ind. Park" don't. "New Mexico", "Panama City" (Florida) and "New South Wales" aren't Mexico, Panama
// or Wales.
function wordPattern(words: string[], caseless: boolean) {
  const list = words.filter((w) => /^[a-z]{2,3}$/.test(w) !== caseless);
  if (!list.length) return null;
  const alt = list.sort((a, b) => b.length - a.length).map((w) => escape(caseless ? w : w.toUpperCase())).join("|");
  return new RegExp(`(?<![\\p{L}])(?<!new )(?<!new south )(?<!northern )(${alt})(?![\\p{L}])`, caseless ? "iu" : "u");
}
const NAME_PATTERNS = COUNTRIES.map((c) => ({ country: c, named: wordPattern(c.words, true), coded: wordPattern(c.words, false) }));
const CITY_PATTERNS = COUNTRIES.filter((c) => c.cities.length).map((c) => ({
  country: c,
  re: new RegExp(`(?<![\\p{L}])(${c.cities.map(escape).sort((a, b) => b.length - a.length).join("|")})(?![\\p{L}])`, "iu"),
}));

// The countries a piece of text names outright ("Berlin, Germany", "Remote - UK", "EMEA (Ireland)").
export function countriesNamed(text: string): Country[] {
  text = text.replace(/panama city/gi, "");
  return NAME_PATTERNS.filter(({ named, coded }) => named?.test(text) || coded?.test(text)).map((p) => p.country);
}

// The countries a piece of text points at by a city alone ("Bengaluru", "Tokyo Office"), with the city as written in
// the list. Only for text that names no US state or Canadian province: callers check that first.
export function countriesByCity(text: string): { country: Country; city: string }[] {
  const out: { country: Country; city: string }[] = [];
  for (const { country, re } of CITY_PATTERNS) {
    const m = text.match(re);
    if (m) out.push({ country, city: m[1] });
  }
  return out;
}

// "bengaluru" → "Bengaluru", "são paulo" → "São Paulo", "rio de janeiro" → "Rio de Janeiro".
export const titleCase = (s: string) =>
  s.replace(/(^|[\s-])(\p{L}+)/gu, (_, a: string, w: string) => a + (a && /^(de|do|da|di|del|la|of)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1)));

// "the United Kingdom", "the Netherlands", "Germany": how a country reads in "Jobs in …".
export const countryPhrase = (c: Country) => (/^(United|Netherlands|Philippines|Czech|Dominican)/.test(c.name) ? `the ${c.name}` : c.name);
