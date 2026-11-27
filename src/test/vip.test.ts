import { describe, expect, it } from "vitest";
import { applyCare, cleanDraft, cleanEdit, PRICE_CENTS, PRICE_IDS, currentStats, formatPrice, isUnlocked, petMood, petNeed } from "@/lib/vip";

const base = { name: "Luna", species: "lobo", age: "", gender: "" as const, appearance: "", personality: "", interests: "" };

describe("VIP companions", () => {
  it("pet costs R$ 10, friend R$ 15, bundle of both R$ 20", () => {
    expect(formatPrice(PRICE_CENTS.animal).replace(/\s/g, " ")).toBe("R$ 20,00");
    expect(formatPrice(PRICE_CENTS.friend).replace(/\s/g, " ")).toBe("R$ 25,00");
    expect(formatPrice(PRICE_CENTS.bundle).replace(/\s/g, " ")).toBe("R$ 40,00");
  });

  it("each companion row stores its own price", () => {
    expect(cleanDraft({ ...base, kind: "animal" })?.price_cents).toBe(2000);
    expect(cleanDraft({ ...base, kind: "friend" })?.price_cents).toBe(2500);
  });

  it("the two bundle companions add up to R$ 40", () => {
    const pet = cleanDraft({ ...base, kind: "animal" }, "b")!;
    const friend = cleanDraft({ ...base, kind: "friend" }, "b")!;
    expect(pet.price_cents + friend.price_cents).toBe(4000);
    expect(pet.bundle_id).toBe("b");
  });

  it("editing never touches price or payment status", () => {
    const edit = cleanEdit({ ...base, kind: "friend", personality: "calmo" })!;
    expect(edit.personality).toBe("calmo");
    expect(edit).not.toHaveProperty("price_cents");
    expect(edit).not.toHaveProperty("status");
  });

  it("a new companion waits for payment and is locked until paid", () => {
    const row = cleanDraft({ ...base, kind: "animal" })!;
    expect(row.status).toBe("pending");
    expect(isUnlocked(row)).toBe(false);
    expect(isUnlocked({ status: "paid" })).toBe(true);
  });

  it("charges the matching price at checkout", () => {
    expect(PRICE_IDS).toEqual({ animal: "vip_pet_brl", friend: "vip_friend_brl", bundle: "vip_bundle_brl" });
  });

  it("needs a name", () => {
    expect(cleanDraft({ ...base, name: "   ", kind: "friend" })).toBeNull();
  });

  it("only animals keep a species", () => {
    expect(cleanDraft({ ...base, kind: "friend" })?.species).toBeNull();
    expect(cleanDraft({ ...base, kind: "animal" })?.species).toBe("lobo");
  });

  it("keeps age and gender the customer picked", () => {
    const row = cleanDraft({ ...base, kind: "friend", age: "25", gender: "female" });
    expect(row?.age).toBe(25);
    expect(row?.gender).toBe("female");
  });

  it("drops an invalid age instead of saving it", () => {
    expect(cleanDraft({ ...base, kind: "animal", age: "-3" })?.age).toBeNull();
    expect(cleanDraft({ ...base, kind: "animal", age: "abc" })?.age).toBeNull();
  });
});

describe("pet care", () => {
  const caredAt = "2026-10-29T10:00:00Z";
  const pet = { fullness: 80, fun: 80, energy: 80, attention: 80, cared_at: caredAt };

  it("gets hungry, bored and tired as hours pass", () => {
    const later = new Date("2026-10-29T15:00:00Z").getTime(); // 5h later
    expect(currentStats(pet, later)).toEqual({ fullness: 50, fun: 55, energy: 60, attention: 55 });
  });

  it("feeding fills it up, never above 100", () => {
    expect(applyCare({ fullness: 50, fun: 50, energy: 50, attention: 50 }, "feed").fullness).toBe(85);
    expect(applyCare({ fullness: 90, fun: 50, energy: 50, attention: 50 }, "feed").fullness).toBe(100);
  });

  it("playing is fun but tiring", () => {
    expect(applyCare({ fullness: 50, fun: 50, energy: 50, attention: 50 }, "play")).toEqual({ fullness: 45, fun: 80, energy: 35, attention: 70 });
  });

  it("a neglected pet is sad and says what it needs", () => {
    const s = { fullness: 10, fun: 60, energy: 60, attention: 60 };
    expect(petMood(s)).toBe("sad");
    expect(petNeed(s)).toBe("feed");
    expect(petMood({ fullness: 90, fun: 80, energy: 75, attention: 80 })).toBe("happy");
  });
});

describe("local currency", () => {
  it("shows dollars for English and keeps the real BRL charge", () => {
    expect(formatPrice(1000, "en")).toBe("≈ $1.80 (R$10.00)");
  });
  it("shows yen for Japanese", () => {
    expect(formatPrice(1000, "ja")).toContain("280");
  });
});

import { GALLERY_PRICE_CENTS as _g } from "@/lib/vip";
describe("custom Imgs price", () => {
  it("costs R$ 50", () => expect(_g).toBe(5000));
});

import { levelFor as _lv, canUseExtras, skipXpFor, xpAfterSkip, EXTRAS_PRICE_CENTS as _ep, SKIP_PRICE_CENTS as _sp } from "@/lib/vip";
describe("VIP levels", () => {
  it("starts at level 1 and gains a level every 100 XP", () => {
    expect(_lv(0).level).toBe(1);
    expect(_lv(399).level).toBe(4);
    expect(_lv(400).level).toBe(5);
  });
  it("pet house and bowls unlock at level 25 without an extras payment", () => {
    expect(canUseExtras({ kind: "animal", xp: 2399, status: "paid" })).toBe(false);
    expect(canUseExtras({ kind: "animal", xp: 2400, status: "paid" })).toBe(true);
  });
  it("friend game unlocks free at level 5, not level 25", () => {
    expect(canUseExtras({ kind: "friend", xp: 399, status: "paid" })).toBe(false);
    expect(canUseExtras({ kind: "friend", xp: 400, status: "paid" })).toBe(true);
  });
  it("does not unlock an unpaid companion's game", () => {
    expect(canUseExtras({ kind: "friend", xp: 400, status: "pending" })).toBe(false);
  });
  it("R$5 friend shortcut lands directly on level 5", () => {
    expect(skipXpFor("friend")).toBe(400);
    expect(_lv(xpAfterSkip("friend", 100)).level).toBe(5);
    expect(xpAfterSkip("friend", 800)).toBe(800);
  });
  it("retains the pet shortcut to level 25", () => expect(_lv(skipXpFor("animal")).level).toBe(25));
  it("house, bowls and game cost nothing extra", () => expect(_ep).toBe(0));
  it("only the optional shortcut costs R$5", () => expect(_sp).toBe(500));
});
