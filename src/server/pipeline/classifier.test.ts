import { describe, expect, it } from "vitest";
import { classifyProject } from "./classifier";

describe("classifyProject", () => {
  it("classifies websites including the reference case", () => {
    expect(classifyProject("Build a modern website quickly")).toBe("website");
    expect(classifyProject("Build a website for my bakery. We already have a logo.")).toBe(
      "website",
    );
  });

  it("prefers specialized ecommerce and landing_page over generic website", () => {
    expect(classifyProject("Build an e-commerce website with Shopify checkout")).toBe("ecommerce");
    expect(classifyProject("Create a landing page website for our product launch")).toBe(
      "landing_page",
    );
  });

  it("classifies mobile_app, branding, and content requests", () => {
    expect(classifyProject("Need an iOS and Android mobile app in Flutter")).toBe("mobile_app");
    expect(classifyProject("Design a logo and brand guidelines for our studio")).toBe("branding");
    expect(classifyProject("Looking for copywriting and 5 SEO blog posts")).toBe("content");
  });

  it("falls back to other when no project keywords match or text is empty", () => {
    expect(classifyProject("")).toBe("other");
    expect(classifyProject("   ")).toBe("other");
    expect(classifyProject("Can you help me organize my invoices by Friday?")).toBe("other");
  });
});
