import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getViewer } from "@/lib/social";

// Reads the session on every request, so nothing here can be prerendered.
export const instant = false;

// Your profile is your feed profile; /profile?edit=1 opens its editor.
export default async function ProfilePage({ searchParams }: PageProps<"/profile">) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) redirect("/login?callbackUrl=/profile");
  const { edit } = await searchParams;
  redirect(`/feed/u/${viewer.id}${edit ? "?edit=1" : ""}`);
}
