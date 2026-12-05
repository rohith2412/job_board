import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidateTag } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { FEATURED_STUDENTS_TAG, claimPurchase, findActiveFeatured } from "@/lib/featured";
import { deleteFromR2, r2KeyFromUrl } from "@/lib/r2";
import { FeaturedStudent } from "@/models/FeaturedStudent";

// The record to manage: the purchase behind `sessionId` when given (it must belong to the signed-in user),
// otherwise the user's current featured profile.
async function ownRecord(sessionId: unknown) {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return { error: NextResponse.json({ error: "Please sign in again" }, { status: 401 }) };
  const record =
    typeof sessionId === "string" && sessionId
      ? await claimPurchase(sessionId, { email, name: session?.user?.name })
      : await findActiveFeatured(email);
  if (!record || !record.active || record.removedAt || !record.expiresAt || record.expiresAt <= new Date()) {
    return { error: NextResponse.json({ error: "You don't have an active featured profile" }, { status: 404 }) };
  }
  return { record };
}

// Hides or shows the owner's featured profile. Hidden profiles keep their paid period but aren't shown anywhere.
export async function PATCH(req: NextRequest) {
  await connection();
  const body = await req.json().catch(() => ({}));
  const { record, error } = await ownRecord(body.sessionId);
  if (error) return error;
  if (typeof body.hidden !== "boolean") return NextResponse.json({ error: "Missing hidden" }, { status: 400 });
  await FeaturedStudent.updateOne({ _id: record._id }, { $set: { hidden: body.hidden } });
  revalidateTag(FEATURED_STUDENTS_TAG, "max");
  return NextResponse.json({ hidden: body.hidden });
}

// Removes the owner's featured profile for good: details and photo are deleted, and it stops being shown.
// The payment record is kept (without the profile) for bookkeeping; it can't be reactivated.
export async function DELETE(req: NextRequest) {
  await connection();
  const body = await req.json().catch(() => ({}));
  const { record, error } = await ownRecord(body.sessionId);
  if (error) return error;
  const photoKey = record.image ? r2KeyFromUrl(record.image) : null;
  await FeaturedStudent.updateOne(
    { _id: record._id },
    {
      $set: {
        active: false,
        hidden: true,
        removedAt: new Date(),
        headline: "",
        school: "",
        gradYear: "",
        country: "",
        highlights: [],
        skills: [],
        github: "",
        linkedin: "",
        resume: "",
        portfolio: "",
        links: [],
        image: "",
      },
    }
  );
  // Only delete a photo stored under this record's own folder that no other record still points to.
  const ownsPhoto =
    photoKey?.startsWith(`featured-students/${record._id}/`) &&
    !(await FeaturedStudent.exists({ _id: { $ne: record._id }, image: record.image }));
  if (photoKey && ownsPhoto) {
    await deleteFromR2(photoKey).catch((err) => console.error("Featured photo cleanup failed:", err));
  }
  revalidateTag(FEATURED_STUDENTS_TAG, "max");
  return NextResponse.json({ removed: true });
}
