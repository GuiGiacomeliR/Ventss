import { describe, expect, it } from "vitest";
import { APP_FONTS, TEXT_SCALE, toSettings } from "@/lib/settings";

describe("app settings", () => {
  it("offers Arial and Times New Roman fonts", () => {
    expect(APP_FONTS).toContain("arial");
    expect(APP_FONTS).toContain("times");
  });
  it("keeps a valid saved font and text size", () => {
    const s = toSettings({ font: "times", textSize: "xl", reduceMotion: true, enterToSend: false });
    expect(s).toEqual({ font: "times", textSize: "xl", reduceMotion: true, enterToSend: false });
  });
  it("falls back to the defaults for unknown values", () => {
    expect(toSettings({ font: "comic", textSize: "huge" })).toEqual({
      font: "default",
      textSize: "md",
      reduceMotion: false,
      enterToSend: true,
    });
  });
  it("bigger text sizes scale the page up", () => {
    expect(TEXT_SCALE.md).toBe(100);
    expect(TEXT_SCALE.xl).toBeGreaterThan(TEXT_SCALE.lg);
    expect(TEXT_SCALE.sm).toBeLessThan(100);
  });
});
