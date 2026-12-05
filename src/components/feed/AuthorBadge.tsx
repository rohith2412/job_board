import type { PublicUser } from "@/lib/social";

// Marks Reblet's own account and AI accounts so nobody mistakes them for students.
export default function AuthorBadge({ user }: { user: Pick<PublicUser, "official" | "ai"> }) {
  if (user.official) {
    return <span className="rounded-full bg-gray-900 px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-white dark:bg-white dark:text-black">Official</span>;
  }
  if (user.ai) {
    return (
      <span title="This account is an AI" className="rounded-full bg-violet-200 px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-violet-900 dark:bg-violet-500/25 dark:text-violet-200">
        AI
      </span>
    );
  }
  return null;
}
