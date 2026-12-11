"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import RecruiterLanding from "@/components/post-job/RecruiterLanding";
import EmployerDashboard from "@/components/employers/EmployerDashboard";
import type { AppEntry, PostedJob } from "@/components/employers/types";
import type { RecruiterStats } from "@/lib/data";
import { storage, KEYS, type PostJobDraft } from "@/lib/storage";

type Step = "loading" | "company" | "dashboard" | "job" | "edit" | "success";

export default function PostJobApp({ stats }: { stats: RecruiterStats }) {
  const { data: session, status } = useSession();
  const [step, setStep] = useState<Step>("loading");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const [companyLogo, setCompanyLogo] = useState("");
  const [companyDesc, setCompanyDesc] = useState("");
  const [companyLocation, setCompanyLocation] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const logoInputRef = useRef<HTMLInputElement>(null);
  // A role started on the landing page before signing in. Taken out of storage once, on the first load, and
  // used to fill the post form.
  const draftRef = useRef<PostJobDraft | null | undefined>(undefined);

  const [postedJobs, setPostedJobs] = useState<PostedJob[]>([]);
  const [applications, setApplications] = useState<AppEntry[]>([]);
  const [dashLoading, setDashLoading] = useState(false);
  const [companyExists, setCompanyExists] = useState(false);

  const [jobTitle, setJobTitle] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [jobSalary, setJobSalary] = useState("");
  const [jobType, setJobType] = useState("Full-time");
  const [applyUrl, setApplyUrl] = useState("");
  const [createdSlug, setCreatedSlug] = useState("");
  const [editSlug, setEditSlug] = useState("");

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      setStep("loading");
      return;
    }
    if (draftRef.current === undefined) {
      draftRef.current = storage.get(KEYS.postJobDraft);
      storage.remove(KEYS.postJobDraft);
    }
    fetch("/api/company")
      .then((r) => r.json())
      .then((data) => {
        if (data.company) {
          setCompanyName(data.company.name);
          setCompanyLogo(data.company.logo || "");
          setCompanyDesc(data.company.description || "");
          setCompanyLocation(data.company.location || "");
          setCompanyWebsite(data.company.website || "");
          setCompanyExists(true);
          loadDashboard(true);
        } else {
          // A company name typed on the landing page before signing in.
          setCompanyName(draftRef.current?.company ?? "");
          setStep("company");
        }
      })
      .catch(() => setStep("company"));
  }, [session, status]);

  // `initial` is the load when the page opens, which can run twice; it never pulls someone out of the post form.
  async function loadDashboard(initial = false) {
    setDashLoading(true);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        fetch("/api/company/jobs"),
        fetch("/api/company/applications"),
      ]);
      const jobsData = await jobsRes.json();
      const appsData = await appsRes.json();
      setPostedJobs(jobsData.jobs || []);
      setApplications(appsData.applications || []);
    } catch {}
    setDashLoading(false);
    // A role started on the landing page before signing in goes straight into the post form.
    const draft = draftRef.current;
    if (draft?.title.trim()) {
      draftRef.current = null;
      setEditSlug("");
      setJobTitle(draft.title);
      setJobLocation(draft.location);
      setJobSalary(draft.salary);
      setJobType(draft.type || "Full-time");
      setStep("job");
      return;
    }
    setStep((prev) => (initial && (prev === "job" || prev === "edit") ? prev : "dashboard"));
  }

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("Logo must be under 5MB");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("folder", "logos");
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (data.url) {
        setCompanyLogo(data.url);
      } else {
        alert(data.error || "Upload failed");
      }
    } catch {
      alert("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleCompanySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!companyName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/company", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: companyName,
          logo: companyLogo,
          description: companyDesc,
          location: companyLocation,
          website: companyWebsite,
        }),
      });
      const data = await res.json();
      if (data.company) {
        loadDashboard();
      } else {
        alert(data.error || "Failed to save company");
      }
    } catch {
      alert("Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleJobSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!jobTitle?.trim() || !jobDesc?.trim()) return;
    setSaving(true);
    try {
      if (editSlug) {
        const res = await fetch("/api/company/jobs", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: editSlug,
            title: jobTitle,
            description: jobDesc,
            location: jobLocation,
            salary: jobSalary,
            experienceType: jobType,
            applyUrl,
          }),
        });
        const data = await res.json();
        if (data.job) {
          setEditSlug("");
          loadDashboard();
        } else {
          alert(data.error || "Failed to update job");
        }
      } else {
        const res = await fetch("/api/jobs/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: jobTitle,
            description: jobDesc,
            location: jobLocation,
            salary: jobSalary,
            experienceType: jobType,
            applyUrl,
          }),
        });
        const data = await res.json();
        if (data.job) {
          setCreatedSlug(data.job.slug);
          setStep("success");
        } else {
          alert(data.error || "Failed to post job");
        }
      }
    } catch {
      alert("Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(job: PostedJob) {
    setEditSlug(job.slug);
    setJobTitle(job.title);
    setJobDesc(job.description || "");
    setJobLocation(job.location || "");
    setJobSalary(job.salary || "");
    setJobType(job.experienceType || "Full-time");
    setApplyUrl(job.applyUrl || "");
    setStep("edit");
  }

  function startNewJob() {
    setEditSlug("");
    setJobTitle("");
    setJobDesc("");
    setJobLocation("");
    setJobSalary("");
    setJobType("Full-time");
    setApplyUrl("");
    setStep("job");
  }

  // A new role filled in from an existing one, to tweak and post.
  function startDuplicate(job: PostedJob) {
    setEditSlug("");
    setJobTitle(job.title);
    setJobDesc(job.description || "");
    setJobLocation(job.location || "");
    setJobSalary(job.salary || "");
    setJobType(job.experienceType || "Full-time");
    setApplyUrl(job.applyUrl || "");
    setStep("job");
  }

  // After the company is deleted they start over with an empty company form.
  function onCompanyDeleted() {
    setCompanyName("");
    setCompanyLogo("");
    setCompanyDesc("");
    setCompanyLocation("");
    setCompanyWebsite("");
    setCompanyExists(false);
    setPostedJobs([]);
    setApplications([]);
    setStep("company");
  }

  if (status === "loading" || step === "loading") {
    if (!session && status !== "loading") return <RecruiterLanding stats={stats} />;
    return (
      <main className="min-h-screen bg-white dark:bg-[#0f1113]">
        <div className="mx-auto flex max-w-2xl flex-col gap-4 px-6 pt-20" aria-busy="true" aria-label="Loading">
          <div className="h-8 w-60 animate-pulse rounded-full bg-gray-100 dark:bg-white/10" />
          <div className="h-24 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/10" />
          <div className="h-24 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/10" />
        </div>
      </main>
    );
  }

  if (step === "dashboard") {
    return (
      <main className="min-h-screen bg-white dark:bg-[#0f1113]">
        <EmployerDashboard
          company={{ name: companyName, logo: companyLogo, description: companyDesc, location: companyLocation, website: companyWebsite }}
          jobs={postedJobs}
          applications={applications}
          onNewJob={startNewJob}
          onEditJob={startEdit}
          onDuplicateJob={startDuplicate}
          onEditCompany={() => setStep("company")}
          onChanged={() => loadDashboard()}
          onCompanyDeleted={onCompanyDeleted}
        />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white dark:bg-[#0f1113]">
      <div className="mx-auto max-w-2xl flex flex-col min-h-screen px-6">
        <nav className="flex items-center justify-between py-5">
          {/* Back to the dashboard, or, while setting up a first company, back to the job board */}
          {step === "company" && !companyExists ? (
            <Link href="/jobs" className="text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors dark:text-zinc-400 dark:hover:text-zinc-100">
              &larr; Back
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => loadDashboard()}
              className="cursor-pointer text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              &larr; Dashboard
            </button>
          )}
          {(step === "job" || step === "edit") && (
            <span className="text-xs font-medium text-gray-400 uppercase tracking-wider dark:text-zinc-500">
              {step === "edit" ? "Edit Job" : "New Job"}
            </span>
          )}
        </nav>

        {step === "company" && (
          <form onSubmit={handleCompanySubmit} className="flex-1 flex flex-col gap-6 py-4 max-w-xl mx-auto w-full">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-100">{companyExists ? "Edit company profile" : "Set up your company"}</h1>
              <p className="text-sm text-gray-500 mt-1 dark:text-zinc-400">{companyExists ? "Update your company details visible to candidates." : "Tell candidates about your company before posting a job."}</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Company Name <span className="text-red-400">*</span></label>
              <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Acme Inc." className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-gray-400 transition-colors dark:border-white/10 dark:focus:border-white/40" required />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Company Logo</label>
              <div className="flex items-center gap-4">
                {companyLogo ? (
                  <img src={companyLogo} alt="Logo preview" className="w-14 h-14 rounded-xl object-cover border border-gray-200 dark:border-white/10" />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 border border-gray-200 dark:bg-white/10 dark:text-zinc-500 dark:border-white/10">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                  </div>
                )}
                <button type="button" onClick={() => logoInputRef.current?.click()} disabled={uploading} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:border-gray-400 transition-colors cursor-pointer disabled:opacity-50 dark:border-white/10 dark:text-zinc-400 dark:hover:border-white/30">
                  {uploading ? "Uploading..." : companyLogo ? "Change" : "Upload"}
                </button>
                <input ref={logoInputRef} type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Description</label>
              <textarea value={companyDesc} onChange={(e) => setCompanyDesc(e.target.value)} placeholder="What does your company do?" rows={3} className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-gray-400 transition-colors resize-none dark:border-white/10 dark:focus:border-white/40" />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Location</label>
              <input type="text" value={companyLocation} onChange={(e) => setCompanyLocation(e.target.value)} placeholder="e.g. San Francisco, CA" className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-gray-400 transition-colors dark:border-white/10 dark:focus:border-white/40" />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Website</label>
              <input type="url" value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} placeholder="https://yourcompany.com" className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-gray-400 transition-colors dark:border-white/10 dark:focus:border-white/40" />
            </div>

            <button type="submit" disabled={saving || !companyName.trim()} className="mt-4 w-full py-3.5 rounded-full text-black text-base font-semibold border-2 border-black bg-green-300 shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer">
              {saving ? "Saving..." : companyExists ? "Save Changes" : "Continue"}
            </button>
          </form>
        )}

        {(step === "job" || step === "edit") && (
          <form onSubmit={handleJobSubmit} className="flex-1 flex flex-col gap-6 py-4 max-w-xl mx-auto w-full">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-100">
                {step === "edit" ? "Edit job" : "Post a job"}
              </h1>
              <p className="text-sm text-gray-500 mt-1 dark:text-zinc-400">
                Posting as <span className="font-medium text-gray-700 dark:text-zinc-300">{companyName}</span>
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Job Title <span className="text-red-400">*</span></label>
              <input type="text" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="e.g. Senior Frontend Engineer" className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-gray-400 transition-colors dark:border-white/10 dark:focus:border-white/40" required />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Description <span className="text-red-400">*</span></label>
              <textarea value={jobDesc} onChange={(e) => setJobDesc(e.target.value)} placeholder="Describe the role, responsibilities, and requirements..." rows={6} className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-gray-400 transition-colors resize-none dark:border-white/10 dark:focus:border-white/40" required />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Location</label>
                <input type="text" value={jobLocation} onChange={(e) => setJobLocation(e.target.value)} placeholder="e.g. Remote, New York" className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-gray-400 transition-colors dark:border-white/10 dark:focus:border-white/40" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Salary</label>
                <input type="text" value={jobSalary} onChange={(e) => setJobSalary(e.target.value)} placeholder="e.g. $120k - $180k" className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-gray-400 transition-colors dark:border-white/10 dark:focus:border-white/40" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Job Type</label>
              <select value={jobType} onChange={(e) => setJobType(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-gray-400 transition-colors bg-white dark:border-white/10 dark:focus:border-white/40 dark:bg-[#0f1113]">
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
                <option value="Internship">Internship</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">
                External Apply URL <span className="text-gray-400 font-normal dark:text-zinc-500">(optional)</span>
              </label>
              <input type="url" value={applyUrl} onChange={(e) => setApplyUrl(e.target.value)} placeholder="https://yourcompany.com/careers/apply" className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-gray-400 transition-colors dark:border-white/10 dark:focus:border-white/40" />
              <p className="text-xs text-gray-400 dark:text-zinc-500">Redirect applicants to your website. Leave blank to collect applications on Reblet.</p>
            </div>

            <button type="submit" disabled={saving || !jobTitle?.trim() || !jobDesc?.trim()} className="mt-4 w-full py-3.5 rounded-full text-black text-base font-semibold border-2 border-black bg-green-300 shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer">
              {saving ? "Saving..." : step === "edit" ? "Save Changes" : "Post Job"}
            </button>
          </form>
        )}

        {step === "success" && (
          <div className="flex-1 flex flex-col items-center justify-center text-center pb-20 gap-6">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center dark:bg-green-500/15">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-100">Job posted!</h1>
              <p className="text-sm text-gray-500 mt-2 dark:text-zinc-400">Your job listing is now live on Reblet.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
              <Link href={`/jobs/${createdSlug}`} className="flex-1 py-3 rounded-full text-center text-black text-sm font-semibold border-2 border-black bg-green-300 shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] transition-all">
                View Listing
              </Link>
              <button
                onClick={() => loadDashboard()}
                className="flex-1 py-3 rounded-full text-center text-sm font-medium text-gray-600 border border-gray-200 hover:border-gray-400 transition-colors cursor-pointer dark:text-zinc-400 dark:border-white/10 dark:hover:border-white/30"
              >
                Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
