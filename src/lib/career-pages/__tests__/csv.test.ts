import { describe, expect, it } from "vitest";
import { csvToCompanies, parseCsv } from "../csv";

describe("parseCsv", () => {
  it("handles quotes, commas, line breaks, CRLF and a BOM", () => {
    const text = '﻿name,notes\r\n"Acme, Inc.","said ""hi""\nthen left"\r\nBeta,plain\r\n\r\n';
    expect(parseCsv(text)).toEqual([
      ["name", "notes"],
      ["Acme, Inc.", 'said "hi"\nthen left'],
      ["Beta", "plain"],
    ]);
  });

  it("keeps a last line with no line break", () => {
    expect(parseCsv("a,b\n1,2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
});

describe("csvToCompanies", () => {
  it("maps common column names and numbers rows like a spreadsheet", () => {
    const { companies, error } = csvToCompanies("Company Name,Careers URL,Website,Priority\nAcme,acme.io/careers,acme.io,high\n");
    expect(error).toBeUndefined();
    expect(companies).toEqual([{ row: 2, name: "Acme", careerPageUrl: "acme.io/careers", website: "acme.io", priority: "high" }]);
  });

  it("explains a missing header", () => {
    expect(csvToCompanies("Acme,https://acme.io/careers\n").error).toMatch(/column names/);
    expect(csvToCompanies("").error).toMatch(/empty/);
  });
});
