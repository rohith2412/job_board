import Link from "next/link";

type Props = {
  icon: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  // Link target; without one the row is static and `trailing` (a switch, say) sits on the right.
  href?: string;
  trailing?: React.ReactNode;
};

// One row of the profile menu: round icon, title with an optional line under it, and a chevron or control.
export default function MenuRow({ icon, title, subtitle, badge, href, trailing }: Props) {
  const body = (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-zinc-300">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {icon}
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-gray-900 dark:text-zinc-100">
          {title}
          {badge}
        </span>
        {/* Phones skip the second line so the menu stays short. */}
        {subtitle && <span className="hidden text-xs text-gray-500 sm:block dark:text-zinc-400">{subtitle}</span>}
      </span>
      {trailing ??
        (href && (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-gray-400 dark:text-zinc-500" aria-hidden="true">
            <path d="M9 18l6-6-6-6" />
          </svg>
        ))}
    </>
  );
  const className = "flex items-center gap-3 rounded-xl px-2 py-1.5 sm:py-2";
  return href ? (
    <Link href={href} className={`${className} transition-colors hover:bg-gray-50 dark:hover:bg-white/5`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
