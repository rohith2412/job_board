import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { SavedJob } from "@/models/SavedJob";
import { Application, APPLICATION_STATUSES, type ApplicationStatus } from "@/models/Application";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const jobs = await SavedJob.find({ postedByEmail: session.user.email })
    .select("slug")
    .lean();
  const slugs = jobs.map((j) => (j as any).slug);

  const applications = await Application.find({
    jobSlug: { $in: slugs },
  })
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json({
    applications: JSON.parse(JSON.stringify(applications)),
  });
}

// Moves an applicant along (status) or saves the employer's private notes on them. Only for applications to
// the signed-in employer's own roles.
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, status, employerNote } = (await req.json().catch(() => ({}))) as {
    id?: string;
    status?: string;
    employerNote?: string;
  };
  if (!id || !/^[a-f0-9]{24}$/.test(id)) {
    return NextResponse.json({ error: "Application id required" }, { status: 400 });
  }
  if (status !== undefined && !APPLICATION_STATUSES.includes(status as ApplicationStatus)) {
    return NextResponse.json({ error: "Unknown status" }, { status: 400 });
  }
  if (employerNote !== undefined && (typeof employerNote !== "string" || employerNote.length > 2000)) {
    return NextResponse.json({ error: "Notes can be up to 2,000 characters" }, { status: 400 });
  }
  if (status === undefined && employerNote === undefined) {
    return NextResponse.json({ error: "Nothing to change" }, { status: 400 });
  }

  await connectDB();

  const application = await Application.findById(id);
  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }
  const owns = await SavedJob.exists({ slug: application.jobSlug, postedByEmail: session.user.email });
  if (!owns) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  if (status !== undefined) application.status = status;
  if (employerNote !== undefined) application.employerNote = employerNote;
  await application.save();

  return NextResponse.json({ application: JSON.parse(JSON.stringify(application)) });
}
