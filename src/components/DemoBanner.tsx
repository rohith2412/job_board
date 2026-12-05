// Shown only when the site runs against the demo database (scripts/demo-dev.mjs).
export default function DemoBanner() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "1") return null;
  return (
    <div className="bg-amber-300 px-4 py-1 text-center text-xs font-semibold text-black">
      Demo data · sample accounts and activity, not real users
    </div>
  );
}
