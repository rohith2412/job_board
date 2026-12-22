import Link from "next/link";

type Props = {
  icon: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  // Link target; without one the row is static and `trailing` (a switch, say) sits on the right.
  href?: string;
  trailing?: React.ReactNode;
  // Instead of a link: a button.
  onClick?: () => void;
};

// One row of the profile menu: icon, title with an optional line under it, and a chevron or control.
export default function MenuRow({ icon, title, subtitle, badge, href, trailing, onClick }: Props) {
  const body = (
    <>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-gray-600 dark:text-zinc-300" aria-hidden="true">
        {icon}
      </svg>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5 text-base font-medium leading-tight text-gray-900 dark:text-white">
          {title}
          {badge}
        </span>
        {/* Phones skip the second line so the menu stays short. */}
        {subtitle && <span className="hidden text-xs text-gray-500 sm:block dark:text-zinc-400">{subtitle}</span>}
      </span>
      {trailing ??
        ((href || onClick) && (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-gray-400 dark:text-zinc-500" aria-hidden="true">
            <path d="M9 18l6-6-6-6" />
          </svg>
        ))}
    </>
  );
  const className = "flex min-h-[52px] shrink-0 items-center gap-3.5 px-4 py-2";
  const active = `${className} outline-none transition-colors hover:bg-gray-100 focus-visible:bg-gray-100 dark:hover:bg-white/10 dark:focus-visible:bg-white/10`;
  if (onClick) return <button type="button" onClick={onClick} className={`${active} cursor-pointer text-left`}>{body}</button>;
  return href ? (
    <Link href={href} className={active}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
