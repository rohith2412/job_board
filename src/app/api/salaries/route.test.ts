import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/salaries", () => ({
  findPay: vi.fn(async () => ({ salaries: { asOf: "", jobs: 3, companies: 2, place: "Texas", hourly: false, groups: { USD: { mid: 80_000 } } }, logos: { Mercy: "logo.png" } })),
}));

const ask = async (q: string) => {
  const res = await GET(new NextRequest(`http://localhost/api/salaries?q=${encodeURIComponent(q)}`));
  return { status: res.status, body: await res.json() };
};

describe("the salary search's answer", () => {
  beforeEach(() => vi.mocked(getServerSession).mockResolvedValue(null));

  it("has no pay in it for someone signed out", async () => {
    expect(await ask("nurse")).toEqual({ status: 200, body: { jobs: 3, companies: 2, place: "Texas", hourly: false } });
  });

  it("has the pay for someone signed in", async () => {
    vi.mocked(getServerSession).mockResolvedValue({ user: { name: "A" } });
    expect((await ask("nurse")).body).toMatchObject({ jobs: 3, groups: { USD: { mid: 80_000 } } });
  });

  it("wants something to search for", async () => {
    expect((await ask("  ")).status).toBe(400);
  });
});
