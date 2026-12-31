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
    [/^git ?hub( profile)?( url| link)?$/, "github"],
    [/^((personal )?(website|portfolio)|(website|portfolio) ?(\/|or) ?(website|portfolio))( url| link)?$/, "website"],
    [/^(current )?(location|city)( \(city\))?$/, "location"],
  ];

  function cleanLabel(label) {
    return label
      .toLowerCase()
      .replace(/\((optional|required)\)/g, "")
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

  const COUNTRIES = { usa: "united states", us: "united states", "united states of america": "united states", uk: "united kingdom" };

  // Which suggested place is the one they saved, or -1. "London" could be several places, so it has to be the only fit.
  function matchPlace(saved, options) {
    const parts = (place) => place.toLowerCase().split(",").map((p) => COUNTRIES[p.trim()] ?? p.trim()).filter(Boolean);
    const [city, ...rest] = parts(saved);
    if (!city) return -1;
    const fits = options.flatMap((option, i) => {
      const [first, ...others] = parts(option);
      return first === city && rest.every((r) => others.includes(r)) ? [i] : [];
    });
    return fits.length === 1 ? fits[0] : -1;
  }

  globalThis.rebletMatch = { matchField, matchPlace, isApply };
})();
