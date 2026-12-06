/* eslint-disable @next/next/no-img-element -- profile photos come from Google and R2 at many sizes */
import DefaultAvatar from "@/components/DefaultAvatar";

export default function Avatar({ image, size = 40, official = false }: { name: string; image: string; size?: number; official?: boolean }) {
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
      loading="lazy"
      decoding="async"
      className="shrink-0 rounded-full object-cover bg-gray-100 dark:bg-white/10"
      style={{ width: size, height: size }}
    />
  ) : (
    <DefaultAvatar size={size} />
  );
}
