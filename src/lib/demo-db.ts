// True when the app talks to the demo database (demo mode, or a MongoDB database whose name ends in "_demo").
export function usingDemoDatabase() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "1") return true;
  try {
    return new URL(process.env.MONGODB_URI ?? "").pathname.replace(/^\//, "").endsWith("_demo");
  } catch {
    return false;
  }
}
