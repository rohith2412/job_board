import type { ApplicationStatus } from "@/lib/application-status";

export interface PostedJob {
  _id: string;
  slug: string;
  title: string;
  location: string;
  salary: string;
  experienceType: string;
  description: string;
  applyUrl: string;
  featured: boolean;
  applicationCount: number;
  createdAt: string;
}

export interface AppEntry {
  _id: string;
  jobSlug: string;
  jobTitle: string;
  applicantName: string;
  applicantEmail: string;
  resumeUrl: string;
  note: string;
  status?: ApplicationStatus;
  employerNote?: string;
  createdAt: string;
}

export interface CompanyInfo {
  name: string;
  logo: string;
  description: string;
  location: string;
  website: string;
}

export interface Insights {
  days: number;
  perJob: Record<string, { views: number; clicks: number }>;
  daily: { date: string; views: number; clicks: number; applications: number }[];
}
