// Reads a CSV file (as Excel, Google Sheets and Numbers save it) into rows of cells: quoted cells may hold commas,
// line breaks and doubled quotes; a byte-order mark and Windows line endings are fine.
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const input = text.replace(/^﻿/, "");
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && input[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  // Blank lines carry nothing.
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export type CsvCompany = { row: number; name: string; website: string; careerPageUrl: string; priority: string };

// Column names people are likely to use for each field, compared without case, spaces or punctuation.
const COLUMNS: Record<"name" | "website" | "careerPageUrl" | "priority", string[]> = {
  name: ["name", "company", "companyname", "employer"],
  website: ["website", "companywebsite", "site", "homepage", "domain"],
  careerPageUrl: ["careerpageurl", "careerpage", "careersurl", "careerurl", "careers", "careerspage", "jobsurl", "jobspage", "url"],
  priority: ["priority", "frequency", "monitoringfrequency"],
};

const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

// The companies in a CSV with a header row. Rows are numbered as a spreadsheet shows them (the header is row 1).
export function csvToCompanies(text: string): { companies: CsvCompany[]; error?: string } {
  const rows = parseCsv(text);
  if (!rows.length) return { companies: [], error: "The file is empty." };
  const header = rows[0].map(key);
  const col = (field: keyof typeof COLUMNS) => header.findIndex((h) => COLUMNS[field].includes(h));
  const at = { name: col("name"), website: col("website"), careerPageUrl: col("careerPageUrl"), priority: col("priority") };
  if (at.name < 0 || at.careerPageUrl < 0) {
    return { companies: [], error: "The first row needs column names, including name and career_page_url (website and priority are optional)." };
  }
  const cell = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
  return {
    companies: rows.slice(1).map((r, i) => ({
      row: i + 2,
      name: cell(r, at.name),
      website: cell(r, at.website),
      careerPageUrl: cell(r, at.careerPageUrl),
      priority: cell(r, at.priority),
    })),
  };
}
