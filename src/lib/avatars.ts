// Built-in profile pictures users can pick instead of their Google photo (files in public/avatars).
// Users store a number ("avatar:7"), not a file name, so these images can be swapped later.
export const AVATARS = [
  { src: "/avatars/avatar-01-green-smile.svg", label: "Green smile" },
  { src: "/avatars/avatar-02-purple-zigzag.svg", label: "Purple zigzag" },
  { src: "/avatars/avatar-03-orange-egg.svg", label: "Orange egg" },
  { src: "/avatars/avatar-04-pink-spiky.svg", label: "Pink spiky" },
  { src: "/avatars/avatar-05-cyan-teardrop.svg", label: "Cyan teardrop" },
  { src: "/avatars/avatar-06-lime-face.svg", label: "Lime face" },
  { src: "/avatars/avatar-07-teal-antenna.svg", label: "Teal antenna" },
  { src: "/avatars/avatar-08-magenta-angry.svg", label: "Magenta angry" },
  { src: "/avatars/avatar-09-coral-flower.svg", label: "Coral flower" },
  { src: "/avatars/avatar-10-indigo-triangle.svg", label: "Indigo triangle" },
  { src: "/avatars/avatar-11-gold-heart.svg", label: "Gold heart" },
  { src: "/avatars/avatar-12-gray-simple.svg", label: "Gray simple" },
  { src: "/avatars/avatar-13-lime-spiky.svg", label: "Lime spiky" },
  { src: "/avatars/avatar-14-blue-tongue.svg", label: "Blue tongue" },
  { src: "/avatars/avatar-15-pink-blush.svg", label: "Pink blush" },
] as const;

export const AVATAR_PREFIX = "avatar:";

export function avatarToken(n: number) {
  return `${AVATAR_PREFIX}${n}`;
}

// Avatar number (1-based) for "avatar:7" or a legacy "/avatars/<file>.svg" path; null for anything else.
export function avatarNumber(value: unknown): number | null {
  if (typeof value !== "string") return null;
  if (value.startsWith(AVATAR_PREFIX)) {
    const n = Number(value.slice(AVATAR_PREFIX.length));
    return Number.isInteger(n) && n >= 1 ? n : null;
  }
  const i = AVATARS.findIndex((a) => a.src === value);
  return i >= 0 ? i + 1 : null;
}

export function isAvatar(value: unknown): value is string {
  return avatarNumber(value) !== null;
}

// The image URL to show for a stored profile picture. People no longer pick built-in avatars: a stored
// avatar number shows as no photo (the gray silhouette), except for Reblet's own, AI and demo accounts,
// which pass `builtIn`. Numbers beyond the current set wrap around.
export function resolveImage(value: string | null | undefined, builtIn = false): string {
  const n = avatarNumber(value);
  if (n === null) return value ?? "";
  if (!builtIn) return "";
  return AVATARS[(n - 1) % AVATARS.length].src;
}
