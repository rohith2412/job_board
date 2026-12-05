import ProfileView from "./ProfileView";

// Profiles are rendered per request from the user id; nothing here can be prerendered.
export const instant = false;

export default async function ProfilePage({ params }: PageProps<"/feed/u/[id]">) {
  const { id } = await params;
  return <ProfileView id={id} />;
}
