import { connection, NextResponse } from "next/server";
import { getCompanyLogos } from "@/lib/data";
import { connectDB } from "@/lib/mongodb";
import { SavedJob } from "@/models/SavedJob";

// The newest jobs on the board, for the "just posted a new role" notice on the jobs pages.
export async function GET() {
  await connection();
  await connectDB();
  const [jobs, logos] = await Promise.all([
    SavedJob.find({ featured: true }).sort({ createdAt: -1 }).limit(12).select("slug title company createdAt").lean() as unknown as Promise<
      { slug: string; title: string; company: string; createdAt: Date }[]
    >,
    getCompanyLogos(),
  ]);
  return NextResponse.json(
    { jobs: jobs.map((j) => ({ slug: j.slug, title: j.title, company: j.company, logo: logos[j.company] ?? "", createdAt: j.createdAt })) },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } }
  );
}
