import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { revalidatePath, revalidateTag } from "next/cache";
import { companyLogoTag } from "@/lib/company-logos";
import { Company } from "@/models/Company";
import { SavedJob } from "@/models/SavedJob";
import { Application } from "@/models/Application";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const company = await Company.findOne({ userEmail: session.user.email }).lean();
  return NextResponse.json({ company: company ? JSON.parse(JSON.stringify(company)) : null });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, logo, description, location, website } = await req.json();
  if (!name?.trim()) {
    return NextResponse.json({ error: "Company name is required" }, { status: 400 });
  }

  await connectDB();
  const company = await Company.findOneAndUpdate(
    { userEmail: session.user.email },
    {
      name: name.trim(),
      logo: logo || "",
      description: description?.trim() || "",
      location: location?.trim() || "",
      website: website?.trim() || "",
      userEmail: session.user.email,
    },
    { upsert: true, new: true }
  ).lean();
  // The company's job pages show its new logo.
  revalidateTag(companyLogoTag(name.trim()), "max");

  return NextResponse.json({ company: JSON.parse(JSON.stringify(company)) });
}

// Deletes the signed-in employer's company profile, every role they posted and all applications to them.
// The account itself stays; they can set up a company again later.
export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const jobs = await SavedJob.find({ postedByEmail: session.user.email }).select("slug").lean();
  const slugs = jobs.map((j) => (j as { slug: string }).slug);
  await Promise.all([
    Application.deleteMany({ jobSlug: { $in: slugs } }),
    SavedJob.deleteMany({ postedByEmail: session.user.email }),
    Company.deleteOne({ userEmail: session.user.email }),
  ]);

  revalidatePath("/jobs");
  revalidatePath("/companies");
  revalidatePath("/");
  for (const slug of slugs) revalidatePath(`/jobs/${slug}`);

  return NextResponse.json({ deleted: true, roles: slugs.length });
}
