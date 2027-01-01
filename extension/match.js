// Works out which saved detail a form field is asking for, or null to leave it to the person.
// When unsure it says null: an empty box gets noticed, a wrong answer gets sent.
// A plain script, not a module, because Chrome loads content scripts that way.
(() => {
  // Standard fields, by id, name or autocomplete with only the letters kept: Greenhouse's "first_name", Workable's
  // "firstname", Ashby's "_systemfield_name", Lever's "urls[LinkedIn]".
  const NAMES = {
    firstname: "firstName", givenname: "firstName",
    lastname: "lastName", familyname: "lastName", surname: "lastName",
    preferredname: "preferredName",
    fullname: "fullName", systemfieldname: "fullName",
    email: "email", emailaddress: "email", systemfieldemail: "email",
    phone: "phone", phonenumber: "phone", tel: "phone",
    candidatelocation: "location",
    streetaddress: "address", zip: "postal", zipcode: "postal", postalcode: "postal",
    urlslinkedin: "linkedin", urlsgithub: "github", urlsportfolio: "website",
  };

  // The company's own questions only have a label. The whole label has to fit, so "LinkedIn Profile" is filled in and
  // "Did you find us on LinkedIn?" or "Your manager's email" isn't.
  const LABELS = [
    [/^(legal )?first name$/, "firstName"],
    [/^(legal )?last name$/, "lastName"],
    [/^((legal )?full )?name$/, "fullName"],
    [/^preferred (first )?name$/, "preferredName"],
    [/^email( address)?$/, "email"],
    [/^(phone|mobile)( number)?$/, "phone"],
    [/^linked ?in( profile)?( url| link)?$/, "linkedin"],
    [/^git ?hub( or similar portfolio)?( profile)?( url| link)?$/, "github"],
    [/^((personal )?(website|portfolio)|(website|portfolio) ?(\/|or) ?(website|portfolio))( url| link)?$/, "website"],
    [/^((current )?location( \(city\))?|current city|(please enter your )?current (working )?location|where (are you|do you) (currently )?(located|based|live))$/, "location"],
    [/^city$/, "city"],
    [/^(current )?country( of residence| ?\/ ?region)?$/, "country"],
    [/^(state|province|(state|province) ?(\/|or) ?(state|province)|which u\.?s\.? state do you (currently )?(reside|live) in)$/, "region"],
    [/^(street |home |mailing )?address( line 1)?$/, "address"],
    [/^((zip|postal)( code)?|zip( code)? ?(\/|or) ?postal( code)?|postal( code)? ?(\/|or) ?zip( code)?|postcode)$/, "postal"],
    [/^(who is your )?(current|most recent|previous|last)( (or|\/) (current|most recent|previous|last))? (company|employer)( name)?$/, "employer"],
    [/^(school|university|college)( name)?$/, "school"],
    [/^(degree|highest degree)$/, "degree"],
    [/^(discipline|field of study|major)$/, "discipline"],
  ];

  function cleanLabel(label) {
    return label
      .toLowerCase()
      .replace(/\((optional|required|if|please|e\.g)\b[^)]*\)/g, "")
      .replace(/[*✱:?]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^(what is |what's )?(your|the link to your|link to your) /, "");
  }

  const letters = (text) => text.toLowerCase().replace(/[^a-z]/g, "").replace(/^(jobapplication|candidate)(?=(first|last)name|email|phone)/, "");

  function matchField({ id = "", name = "", autocomplete = "", label = "" }) {
    const text = cleanLabel(label);
    const byLabel = LABELS.find(([pattern]) => pattern.test(text))?.[1];
    if (byLabel) return byLabel;
    for (const key of [id, name, autocomplete].map(letters)) if (Object.hasOwn(NAMES, key)) return NAMES[key];
    return null;
  }

  // The button on a job's page that leads to its form.
  const isApply = (text) => /^(apply( now| here| online)?|apply (for|to) (this|the) (job|position|role|opening)|i.?m interested)$/i.test(text.replace(/\s+/g, " ").trim());

  const COUNTRIES = { usa: "united states", us: "united states", "u.s.": "united states", "u.s.a.": "united states", "united states of america": "united states", uk: "united kingdom", "u.k.": "united kingdom" };
  const country = (name) => COUNTRIES[name.trim().toLowerCase()] ?? name.trim().toLowerCase();
  const NAMED = "united states,canada,india,united kingdom,australia,germany,france,ireland,netherlands,spain,italy,portugal,poland,sweden,norway,denmark,finland,switzerland,austria,belgium,singapore,japan,china,hong kong,taiwan,south korea,philippines,indonesia,malaysia,vietnam,thailand,pakistan,bangladesh,sri lanka,united arab emirates,saudi arabia,israel,turkey,egypt,nigeria,kenya,ghana,south africa,brazil,mexico,argentina,colombia,chile,peru,new zealand,romania,ukraine,greece,hungary,czech republic,luxembourg,estonia,latvia,lithuania,bulgaria,croatia,serbia".split(",");

  // The countries a question names. "us" in small letters is a word, not a country.
  function countriesIn(question) {
    const text = question.toLowerCase();
    const found = new Set(NAMED.filter((name) => new RegExp(`\\b${name}\\b`).test(text)));
    if (/\bU\.?S\.?(A\.?)?(?![A-Za-z])/.test(question)) found.add("united states");
    if (/\bU\.?K\.?(?![A-Za-z])/.test(question)) found.add("united kingdom");
    if (/\bE\.?U\.?(?![A-Za-z])|european (union|economic)|\beea\b/i.test(question)) found.add("eu");
    return [...found];
  }

  // Answers to common questions, worked out from what the person saved: { wants } lists them best first, or null. It
  // answers only what their own details settle. `strict` is for work permits, where a longer option can mean more.
  function answerFor(question, details) {
    const text = question.toLowerCase().replace(/[’]/g, "'").replace(/\((please|if)\b[^)]*\)/g, "").replace(/\s+/g, " ").trim();
    const yes = (is) => ({ wants: [is ? "Yes" : "No"] });
    if (/^(how|where) did you (first |originally )?(hear|find out|find|learn)\b/.test(text)) return { wants: ["Reblet", "Job board", "Online job board", "Job boards", "Job site", "Other"] };
    if (/pronouns/.test(text)) return details.pronouns ? { wants: [details.pronouns] } : null;
    if (/\b(expected|desired|expectations?)\b/.test(text) && /\b(salary|compensation|pay)\b/.test(text)) return details.salary ? { wants: [details.salary] } : null;
    if (/\bstart date\b|when (can|could|are|would) you (be )?(able |available )?(to )?start|soonest.{0,30}\bstart\b|notice period|(earliest|available|availability).{0,20}\bstart\b/.test(text)) return details.start ? { wants: [details.start] } : null;
    if (/^(how|what|which|in what|in which|where|if|please|explain)\b/.test(text)) return null;

    const named = countriesIn(question);
    if (/^(do you (currently )?(reside|live)|are you (currently )?(located|based|living|residing)) in [^,]*$/.test(text)) {
      const own = details.location?.split(",");
      const place = text.replace(/^.*? in (the )?/, "").replace(/[?*✱. ]+$/, "");
      return own?.length > 1 && named.length === 1 && named[0] !== "eu" && country(place) === named[0] ? yes(country(own.at(-1)) === named[0]) : null;
    }

    const sponsor = /sponsor/.test(text);
    const allowed = /authori[sz]ed to work|(right|permission|eligible|entitled|able) to (legally )?work|legal right to perform|legally work|work authori[sz]ation/.test(text);
    if (!sponsor && !allowed) return privacy(text, details);
    // "Is your right to work based on a visa?" asks the opposite.
    if (!sponsor && /visa|permit|obtain|expir|restrict|limit|based/.test(text)) return null;
    if (/security clearance|citizen/.test(text) || named.length > 1 || named[0] === "eu") return null;
    const places = (details.work ?? "").split(/[,;]/).filter((p) => p.trim()).map(country);
    const can = named.length ? (places.length ? places.includes(named[0]) : null) : { no: true, yes: false }[details.sponsor] ?? null;
    if (can === null) return null;
    const without = /without\b.{0,60}sponsor/.test(text);
    const answer = (is) => ({ ...yes(is), strict: true });
    if (sponsor && !without) return allowed && /\band\b.{0,40}(require|need)/.test(text) ? null : /(require|need|seek|request).{0,80}sponsor/.test(text) ? { wants: [can ? "No" : "Yes"] } : null;
    // Allowed to work there for now, but with a sponsor later, is for the person to say.
    return can || without ? answer(can) : null;
  }

  // Only when they ticked that box, and only notices about handling this application.
  function privacy(text, details) {
    if (!details.privacy || !/privacy|(personal|my|your) (data|information)/.test(text) || /\bsms\b|text messag|marketing|biometric|audio|transcri|recording|background check|contact me|future (job|opportunit|opening)|certify|true and/.test(text)) return null;
    return /consent|agree|acknowledge|accept|confirm|read/.test(text) ? { wants: ["Yes", "I acknowledge", "Acknowledge", "I agree", "Agree", "I consent", "Consent", "I accept", "Accept", "I confirm", "Confirm"] } : null;
  }

  // Which option is the answer, or -1. An option can say more than the answer ("Yes, I am"), when only one does.
  function matchOption({ wants, strict, exact }, options) {
    const plain = (t) => t.toLowerCase().replace(/[’]/g, "'").replace(/\s*\(?\+\d[\d\s-]*\)?$/, "").replace(/\s+/g, " ").trim();
    const all = options.map((o) => country(plain(o)));
    for (const want of wants.map((w) => country(plain(w)))) {
      if (!want) continue;
      const same = all.indexOf(want);
      if (same >= 0) return same;
      if (exact) continue;
      const longer = all.flatMap((o, i) => (o.startsWith(want) && !/[a-z0-9]/.test(o[want.length]) && !(strict && /sponsor|visa|permit/.test(o)) ? [i] : []));
      if (longer.length === 1) return longer[0];
    }
    return -1;
  }

  // What a person's own answer is kept under, to use again when the same question comes up. A question about this one
  // company or job is kept for that company only. Null: not kept.
  function memoryKey(question, company) {
    const text = question.toLowerCase().replace(/[*✱]/g, "").replace(/\s+/g, " ").trim();
    if (text.length < 4 || /gender|\bsex\b|\brace\b|ethnic|hispanic|latin|veteran|disabilit|orientation|transgender|lgbt|religio|password|date of birth|social security/.test(text) || /^(why|tell us|describe|explain)\b|cover letter/.test(text)) return null;
    const own = /\b(we|us|our|ours|here|refer\w*|relocat\w*|commut\w*|office|on-?site|hybrid|consent|agree|acknowledge|certify|confirm|accept)\b|\b(this|the) (company|role|position|job|location|region|country|team)\b/.test(text);
    return (own ? `${company} ` : "") + text.slice(0, 600);
  }

  // Which suggested place is the one they saved, or -1. "London" could be several places, so it has to be the only fit.
  function matchPlace(saved, options) {
    const parts = (place) => place.toLowerCase().split(",").map((p) => country(p)).filter(Boolean);
    const [city, ...rest] = parts(saved);
    if (!city) return -1;
    const fits = options.flatMap((option, i) => {
      const [first, ...others] = parts(option);
      return first === city && rest.every((r) => others.includes(r)) ? [i] : [];
    });
    return fits.length === 1 ? fits[0] : -1;
  }

  globalThis.rebletMatch = { matchField, matchPlace, matchOption, answerFor, memoryKey, isApply };
})();
