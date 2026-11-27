import { describe, it, expect } from "vitest";
import { petCareXp } from "@/lib/companion-levels";
describe("pet care xp", () => {
  it("brincar dá 10", () => expect(petCareXp("play")).toBe(10));
  it("carinho dá 5", () => expect(petCareXp("cuddle")).toBe(5));
  it("comida dá 5", () => expect(petCareXp("feed")).toBe(5));
  it("dormir dá 5", () => expect(petCareXp("rest")).toBe(5));
});
