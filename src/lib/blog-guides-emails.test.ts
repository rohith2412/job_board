import { describe, expect, it } from "vitest";
import { getAllPosts } from "./blog";
import { emailGuides, relatedEmailGuides } from "./blog-guides-emails";

const slugs = new Set(getAllPosts().map((p) => p.slug));
const text = (g: (typeof emailGuides)[number]) => [g.title, g.description, g.content, ...(g.faqs ?? []).flatMap((f) => [f.q, f.a])].join("\n\n");

describe("the email guides", () => {
  it("are ten posts on the blog, each at its own address", () => {
    expect(emailGuides).toHaveLength(10);
    expect(slugs.size).toBe(getAllPosts().length);
    for (const g of emailGuides) expect(slugs.has(g.slug)).toBe(true);
  });

  it("fit in a search result", () => {
    for (const g of emailGuides) {
      expect(`${g.seoTitle} | Reblet`.length, g.seoTitle).toBeLessThanOrEqual(70);
      expect(g.description.length, g.slug).toBeGreaterThan(110);
      expect(g.description.length, g.slug).toBeLessThanOrEqual(165);
    }
  });

  it("are long enough to be useful, and each has the box to the plans once", () => {
    for (const g of emailGuides) {
      expect(g.content.split(/\s+/).length, g.slug).toBeGreaterThan(850);
      expect(g.content.split("\n\n").filter((b) => b.trim() === "[[emails]]"), g.slug).toHaveLength(1);
    }
  });

  it("link only to posts that exist, and never straight to the plans, which are hidden until they're on sale", () => {
    for (const g of emailGuides) {
      for (const [, slug] of text(g).matchAll(/\]\(\/blog\/([^)]+)\)/g)) expect(slugs.has(slug), `${g.slug} → ${slug}`).toBe(true);
      expect(text(g)).not.toMatch(/\]\(\/(pricing|emails)/);
    }
  });

  it("never give away an address", () => {
    // "@company.com" is the made-up domain in the examples.
    for (const g of emailGuides) expect((text(g).match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/gi) ?? []).filter((m) => !/@company(-careers|\.jobs-hr)?\.com$/i.test(m) && !/@company\.jobs$/.test(m)), g.slug).toEqual([]);
  });

  it("list the other nine at the foot of each, and nothing under other posts", () => {
    expect(relatedEmailGuides(emailGuides[0].slug)).toHaveLength(9);
    expect(relatedEmailGuides("technical-interview-mistakes-to-avoid")).toEqual([]);
  });
});
