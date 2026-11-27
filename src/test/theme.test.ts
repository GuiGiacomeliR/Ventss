import { describe, expect, it } from "vitest";
import { APP_MODES, isAppMode, joinGender, splitGender } from "@/lib/theme";

describe("appearance", () => {
  it("offers light and dark, dark first as default", () => {
    expect(APP_MODES).toEqual(["dark", "light"]);
    expect(isAppMode("light")).toBe(true);
    expect(isAppMode("sepia")).toBe(false);
  });
});

describe("gender with 'other'", () => {
  it("saves the person's own words when they pick other", () => {
    expect(joinGender("other", "  Agênero ")).toBe("Agênero");
    expect(joinGender("other", "")).toBe("other");
    expect(joinGender("female", "ignored")).toBe("female");
    expect(joinGender("", "")).toBeNull();
  });
  it("shows saved own words back under 'other'", () => {
    expect(splitGender("Agênero")).toEqual({ choice: "other", custom: "Agênero" });
    expect(splitGender("male")).toEqual({ choice: "male", custom: "" });
  });
});

describe("app colors", () => {
  it("offers Xadrez and 'create your own color'", async () => {
    const { APP_THEMES } = await import("@/lib/theme");
    expect(APP_THEMES).toContain("xadrez");
    expect(APP_THEMES).toContain("custom");
  });
  it("custom colors keep valid picks and fall back for the rest", async () => {
    const { toCustomColors, DEFAULT_CUSTOM, readableOn } = await import("@/lib/theme");
    expect(toCustomColors({ background: "#000000", bubble: "nope" })).toEqual({ ...DEFAULT_CUSTOM, background: "#000000" });
    expect(readableOn("#000000")).toBe("#ffffff");
    expect(readableOn("#ffffff")).toBe("#1b1b1b");
  });
});
