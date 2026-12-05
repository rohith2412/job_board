// Built-in profile pictures users can pick instead of their Google photo (files in public/avatars).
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

export function isAvatar(src: unknown): src is string {
  return typeof src === "string" && AVATARS.some((a) => a.src === src);
}
