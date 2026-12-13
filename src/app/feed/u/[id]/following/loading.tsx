import { HeaderSkeleton, LoadingStatus, PeopleSkeleton } from "@/components/feed/Skeletons";

// Shown the moment the list is opened, while the profile's name and counts load.
export default function FollowingLoading() {
  return (
    <main className="min-h-screen w-full">
      <HeaderSkeleton tabs />
      <PeopleSkeleton />
      <LoadingStatus label="Loading following" />
    </main>
  );
}
