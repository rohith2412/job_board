import { connection, NextResponse } from "next/server";
import { getCompanyLogos } from "@/lib/data";
import { connectDB } from "@/lib/mongodb";
import { SavedJob } from "@/models/SavedJob";

// The newest job of each recently hiring company, for the "just posted a new role" notice on the jobs pages.
export async function GET() {
  await connection();
  await connectDB();
  const [jobs, logos] = await Promise.all([
    // Each company's newest role, newest first, so the notice goes round different companies.
    SavedJob.aggregate<{ slug: string; title: string; company: string; createdAt: Date }>([
      { $match: { featured: true } },
      { $sort: { createdAt: -1 } },
      { $limit: 3000 },
      { $group: { _id: "$company", slug: { $first: "$slug" }, title: { $first: "$title" }, company: { $first: "$company" }, createdAt: { $first: "$createdAt" } } },
      { $sort: { createdAt: -1 } },
      { $limit: 20 },
    ]),
    getCompanyLogos(),
  ]);
  return NextResponse.json(
    { jobs: jobs.map((j) => ({ slug: j.slug, title: j.title, company: j.company, logo: logos[j.company] ?? "", createdAt: j.createdAt })) },
    { headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=120" } }
  );
}
