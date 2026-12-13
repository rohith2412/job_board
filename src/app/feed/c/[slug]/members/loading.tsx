import { HeaderSkeleton, LoadingStatus, PeopleSkeleton } from "@/components/feed/Skeletons";

// Shown the moment the member list is opened, while the community loads.
export default function MembersLoading() {
  return (
    <main className="min-h-screen w-full">
      <HeaderSkeleton backHref="/feed/communities" />
      <PeopleSkeleton />
      <LoadingStatus label="Loading members" />
    </main>
  );
}
