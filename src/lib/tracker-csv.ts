import type { TrackerJob } from "@/lib/data";
import type { TrackerMarkWithDate } from "@/lib/tracker";
import { TRACKER_STATUSES } from "@/lib/tracker-status";

const SITE = "https://www.reblet.com";

// A cell for a CSV file. Text starting with = + - @ is prefixed with ' so spreadsheet apps never run it as a
// formula (job titles come from other sites).
export function csvCell(value: string): string {
  let v = value.replace(/\r?\n/g, " ");
  if (/^[=+\-@\t]/.test(v)) v = `'${v}`;
  return /[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

const day = (iso: string) => (iso ? iso.slice(0, 10) : "");

// The tracker as a CSV file that opens in Excel, Numbers or Google Sheets. The byte-order mark at the start tells
// Excel the file is UTF-8, so names like "Montréal" read right.
export function trackerCsv(jobs: TrackerJob[], marks: Record<string, TrackerMarkWithDate>): string {
  const label: Record<string, string> = Object.fromEntries(TRACKER_STATUSES.map((s) => [s.value, s.label]));
  const lines = [["Company", "Role", "Location", "Level", "Pay", "Posted", "Status", "Applied on", "Note", "Apply link", "Reblet link"].join(",")];
  for (const job of jobs) {
    const slug = job.slugs.find((s) => marks[s]?.status) ?? job.slugs.find((s) => marks[s]?.note) ?? job.slug;
    const mark = marks[slug];
    const status = label[mark?.status ?? ""] ?? "Not applied";
    lines.push(
      [
        job.company,
        job.title,
        job.locations.join("; "),
        job.experienceType,
        job.salary,
        day(job.createdAt),
        job.closed ? `${status} (closed)` : status,
        mark?.status ? day(mark.appliedAt) : "",
        mark?.note ?? "",
        job.link,
        `${SITE}/jobs/${slug}`,
      ]
        .map((v) => csvCell(String(v ?? "")))
        .join(","),
    );
  }
  return "﻿" + lines.join("\r\n") + "\r\n";
}
