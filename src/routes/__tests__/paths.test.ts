import { describe, expect, it } from "vitest";
import { pagePath, swapLanguage } from "../paths";

describe("pagePath", () => {
  it("names the language first", () => {
    expect(pagePath("ar", "workspace")).toBe("/ar/workspace");
    expect(pagePath("en", "trips")).toBe("/en/trips");
  });

  it("gives home the language alone, with no trailing slash", () => {
    expect(pagePath("ar", "home")).toBe("/ar");
  });

  it("carries a destination, escaped", () => {
    expect(pagePath("en", "destination", "d1-2")).toBe("/en/destination/d1-2");
    expect(pagePath("en", "destination", "a/b")).toBe("/en/destination/a%2Fb");
  });

  it("falls back to the plain page when no destination is given", () => {
    expect(pagePath("en", "destination")).toBe("/en/destination");
  });
});

describe("swapLanguage", () => {
  it("changes only the language", () => {
    expect(swapLanguage("/ar/workspace", "en")).toBe("/en/workspace");
    expect(swapLanguage("/en/destination/d1", "ar")).toBe("/ar/destination/d1");
  });

  it("works on the home page", () => {
    expect(swapLanguage("/ar", "en")).toBe("/en");
  });

  it("gives a path with no language one", () => {
    expect(swapLanguage("/", "ar")).toBe("/ar");
  });
});
