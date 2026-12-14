// Filters that take several choices (Level, Location) keep them in one URL value, joined with "|" (a comma can't be
// used: raw locations such as "Austin, TX" contain commas).
const SEP = "|";

export function splitMulti(value: string | null | undefined): string[] {
  return (value ?? "").split(SEP).map((v) => v.trim()).filter(Boolean);
}

export function joinMulti(values: string[]): string | null {
  return values.length ? values.join(SEP) : null;
}

// Adds the choice if it isn't selected, removes it if it is.
export function toggleMulti(value: string | null | undefined, choice: string): string | null {
  const current = splitMulti(value);
  return joinMulti(current.includes(choice) ? current.filter((v) => v !== choice) : [...current, choice]);
}
