// Where an applicant is in the employer's process. Shared by the Application model, its API and the employer
// dashboard. Applications saved before statuses existed count as "new".
export const APPLICATION_STATUSES = ["new", "reviewing", "shortlisted", "rejected", "hired"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  new: "New",
  reviewing: "Reviewing",
  shortlisted: "Shortlisted",
  rejected: "Not a fit",
  hired: "Hired",
};
