// The picture for anyone without a photo: a gray head-and-shoulders silhouette.
export default function DefaultAvatar({ size, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-end justify-center overflow-hidden rounded-full bg-gray-200 text-gray-400 dark:bg-zinc-700 dark:text-zinc-500 ${className}`}
      style={size ? { width: size, height: size } : undefined}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-[88%] w-[88%]">
        <circle cx="12" cy="9" r="4.6" />
        <path d="M2.5 24c0-5.6 4.3-9.4 9.5-9.4s9.5 3.8 9.5 9.4z" />
      </svg>
    </span>
  );
}
