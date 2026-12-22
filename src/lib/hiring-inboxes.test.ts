import { expect, it } from "vitest";
import { HiringInbox } from "@/models/HiringInbox";

it("a listed email can't be a person's own address", async () => {
  await expect(new HiringInbox({ email: "jane.doe@example.com", kind: "person", company: "Example" }).validate()).rejects.toThrow(/kind/);
});
