import { describe, expect, it } from "vitest";
import { ar } from "../ar";
import { en } from "../en";

/** Every key in both dictionaries, as "nav.map", so a gap names itself. */
function shape(value: unknown, path = ""): string[] {
  if (typeof value === "function") return [`${path}()`];
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, inner]) =>
      shape(inner, path ? `${path}.${key}` : key));
  }
  return [path];
}

describe("the two dictionaries", () => {
  it("carry exactly the same keys", () => {
    expect(shape(ar).sort()).toEqual(shape(en).sort());
  });

  it("leave no value empty", () => {
    const empty = (value: unknown, path = ""): string[] =>
      typeof value === "string" && !value.trim() ? [path]
        : value && typeof value === "object"
          ? Object.entries(value).flatMap(([k, v]) => empty(v, path ? `${path}.${k}` : k))
          : [];
    expect(empty(en)).toEqual([]);
    expect(empty(ar)).toEqual([]);
  });

  it("carry a locale a browser can format dates with", () => {
    for (const [language, { locale }] of [["en", en], ["ar", ar]] as const) {
      expect(locale.split("-")[0]).toBe(language);
      expect(() => new Intl.DateTimeFormat(locale)).not.toThrow();
    }
  });
});

describe("Arabic plurals", () => {
  it("counts places the way Arabic counts", () => {
    expect(ar.trips.places(1)).not.toContain("1");
    expect(ar.trips.places(2)).not.toContain("2");
    expect(ar.trips.places(3)).toContain("3");
    expect(ar.trips.places(11)).toContain("11");
  });
});

describe("visit lengths", () => {
  const cases: [number, string, string][] = [
    [45, "45 min", "45 دقيقة"],
    [60, "1 hr", "ساعة"],
    [75, "1 hr 15", "ساعة و15 دقيقة"],
    [90, "1 hr 30", "ساعة ونصف"],
    [120, "2 hr", "ساعتان"],
    [195, "3 hr 15", "3 ساعات و15 دقيقة"],
  ];
  it.each(cases)("reads %i minutes in both languages", (minutes, english, arabic) => {
    expect(en.workspace.duration(minutes)).toBe(english);
    expect(ar.workspace.duration(minutes)).toBe(arabic);
  });
});
