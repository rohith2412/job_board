import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ demo: false, admin: true, saved: new Map<string, string>() }));
vi.mock("@/lib/demo-db", () => ({ usingDemoDatabase: () => state.demo }));
vi.mock("@/lib/admin-auth", () => ({ isAdmin: async () => state.admin }));
vi.mock("@/lib/mongodb", () => ({ connectDB: async () => {} }));
vi.mock("@/models/SiteVariable", () => {
  const all = () => [...state.saved].map(([_id, value]) => ({ _id, value })).sort((a, b) => a._id.localeCompare(b._id));
  return {
    SiteVariable: {
      find: () => ({ lean: async () => all(), select: () => ({ sort: () => ({ lean: async () => all() }) }) }),
      findById: (id: string) => ({ lean: async () => all().find((v) => v._id === id) ?? null }),
      updateOne: async ({ _id }: { _id: string }, { $set }: { $set: { value: string } }) => void state.saved.set(_id, $set.value),
      deleteOne: async ({ _id }: { _id: string }) => void state.saved.delete(_id),
    },
  };
});

const { loadVariables } = await import("@/lib/site-variables");
const { encrypt } = await import("@/lib/secret-box");
const { GET, POST } = await import("@/app/api/admin/variables/route");
const post = (body: unknown) => POST(new Request("https://example.test", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  Object.assign(state, { demo: false, admin: true });
  vi.stubEnv("NEXTAUTH_SECRET", "one");
  vi.stubEnv("FROM_VERCEL", "old");
});
afterEach(async () => {
  state.saved.clear();
  await loadVariables();
  vi.unstubAllEnvs();
});

describe("variables from the admin page", () => {
  it("work at once, win over Vercel's, and give Vercel's back when removed", async () => {
    expect(await (await post({ name: "FROM_VERCEL", value: " new " })).json()).toEqual({ names: ["FROM_VERCEL"] });
    expect(process.env.FROM_VERCEL).toBe("new");
    await post({ name: "FROM_VERCEL", value: "newer" });
    await post({ name: "ONLY_HERE", value: "x" });
    expect([process.env.FROM_VERCEL, process.env.ONLY_HERE]).toEqual(["newer", "x"]);
    await post({ remove: "FROM_VERCEL" });
    await post({ remove: "ONLY_HERE" });
    expect([process.env.FROM_VERCEL, "ONLY_HERE" in process.env]).toEqual(["old", false]);
  });
  it("reach a copy of the site that is already running", async () => {
    state.saved.set("ONLY_HERE", encrypt("ONLY_HERE", "from another copy"));
    await loadVariables();
    expect(process.env.ONLY_HERE).toBe("from another copy");
  });
  it("are listed by name, saved encrypted, and shown only when asked", async () => {
    await post({ name: "SOME_KEY", value: "very-secret" });
    expect(await (await GET()).text()).toBe('{"names":["SOME_KEY"]}');
    expect([...state.saved.values()].join()).not.toContain("very-secret");
    expect(await (await post({ show: "SOME_KEY" })).json()).toEqual({ value: "very-secret" });
  });
  it("are only for the admin", async () => {
    state.saved.set("SOME_KEY", encrypt("SOME_KEY", "very-secret"));
    state.admin = false;
    for (const res of [await GET(), await post({ show: "SOME_KEY" }), await post({ remove: "SOME_KEY" }), await post({ name: "A", value: "b" })]) expect(res.status).toBe(401);
    expect([...state.saved.keys()]).toEqual(["SOME_KEY"]);
  });
  it("can't replace what the site needs to start, or be empty", async () => {
    for (const name of ["MONGODB_URI", "NEXTAUTH_SECRET", "NEXTAUTH_URL", "NEXT_PUBLIC_X", "CRON_SECRET", "NODE_OPTIONS", "VERCEL", "FIREWALL_MODE", "PATH", "lower", "A B", "", undefined]) {
      expect((await post({ name, value: "x" })).status).toBe(400);
    }
    expect((await post({ name: "SOME_KEY", value: " " })).status).toBe(400);
    // Even when it gets into the database some other way.
    state.saved.set("NODE_OPTIONS", encrypt("NODE_OPTIONS", "--x"));
    await loadVariables();
    expect(process.env.NODE_OPTIONS).not.toBe("--x");
  });
  it("can't bring a live Stripe key into the demo", async () => {
    state.demo = true;
    expect((await post({ name: "STRIPE_SECRET_KEY", value: "sk_live_abcdefghij" })).status).toBe(400);
  });
});
