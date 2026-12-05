/* eslint-disable @next/next/no-img-element -- profile photos come from Google and R2 at many sizes */
export default function Avatar({ name, image, size = 40, official = false }: { name: string; image: string; size?: number; official?: boolean }) {
  const initial = name.trim()[0]?.toUpperCase() ?? "?";
  if (official) {
    return <img src="/favicon.png" alt="" width={size} height={size} className="shrink-0 rounded-full bg-green-300" style={{ width: size, height: size }} />;
  }
  return image ? (
    <img
      src={image}
      alt=""
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className="shrink-0 rounded-full object-cover bg-gray-100 dark:bg-zinc-800"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-green-200 font-bold text-green-800 dark:bg-green-900 dark:text-green-200"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initial}
    </span>
  );
}
