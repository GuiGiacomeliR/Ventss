import { describe, expect, it } from "vitest";
import { galleryFor, GALLERY_POOL, layoutRows, PSI_IMAGE, shuffleGallery } from "@/lib/gallery";

describe("Imgs gallery", () => {
  it("has about 200 images", () => {
    expect(GALLERY_POOL.length).toBeGreaterThanOrEqual(190);
  });

  it("shows every image (including the Ψ) when gender doesn't filter any", () => {
    const all = shuffleGallery("nonbinary");
    expect(all).toHaveLength(GALLERY_POOL.length);
    expect(new Set(all.map((k) => k.src)).size).toBe(GALLERY_POOL.length);
    expect(all).toContain(PSI_IMAGE);
  });

  it("changes the order each time and the Ψ is not always first", () => {
    const firsts = new Set(Array.from({ length: 30 }, () => shuffleGallery(null)[0]!.src));
    expect(firsts.size).toBeGreaterThan(1);
    const positions = new Set(Array.from({ length: 50 }, () => shuffleGallery(null).indexOf(PSI_IMAGE)));
    expect(positions.size).toBeGreaterThan(1);
  });

  it("hides pink pictures from men", () => {
    const men = galleryFor("male");
    expect(men.some((g) => /flamingo|cherry/i.test(g.en))).toBe(false);
    expect(GALLERY_POOL.some((g) => /flamingo/i.test(g.en))).toBe(true);
  });

  it("hides howling wolves from women", () => {
    const women = galleryFor("female");
    expect(women.some((g) => g.en === "Wolf under the moon")).toBe(false);
    expect(galleryFor("male").some((g) => g.en === "Wolf under the moon")).toBe(true);
  });

  it("lays every image out in rows that fill 12 columns", () => {
    for (const n of [200, 199, 198]) {
      const rows = layoutRows(n);
      expect(rows.flat()).toHaveLength(n);
      for (const r of rows) expect(r.reduce((a, b) => a + b, 0)).toBe(12);
    }
  });
});

import { filterThemes as _ft, GALLERY_POOL as _gp } from "@/lib/gallery";
describe("custom Imgs themes", () => {
  it("only chosen themes plus the Ψ remain", () => {
    const out = _ft(_gp, ["agua"]);
    expect(out.every((g) => g.theme === "agua" || g.theme === "psi")).toBe(true);
    expect(out.some((g) => g.theme === "psi")).toBe(true);
  });
  it("no theme chosen keeps everything", () => {
    expect(_ft(_gp, []).length).toBe(_gp.length);
  });
});

describe("custom 'Outro' theme", () => {
  const list = [
    { src: "a/gato.jpg", w: 1, h: 1, theme: "animais", pt: "Gato na janela", en: "Cat" },
    { src: "a/mar.jpg", w: 1, h: 1, theme: "agua", pt: "Mar calmo", en: "Sea" },
    { src: "psi.png", w: 1, h: 1, theme: "psi", pt: "Ψ", en: "Ψ" },
  ] as never[];
  it("keeps pictures matching the buyer's words plus Ψ", () => {
    expect(_ft(list, ["other:gato"]).map((g: { src: string }) => g.src)).toEqual(["a/gato.jpg", "psi.png"]);
  });
});
