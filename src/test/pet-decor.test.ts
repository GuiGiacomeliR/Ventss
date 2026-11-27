import { describe, expect, it } from "vitest";
import { reactionForDecor } from "../lib/pet-decor";

describe("pet decoration interactions", () => {
  it("jumps onto a mushroom", () => expect(reactionForDecor("🍄")).toBe("jump"));
  it("hugs a star from behind", () => expect(reactionForDecor("⭐")).toBe("hug"));
  it("gets pricked by the pine tree", () => expect(reactionForDecor("🌲")).toBe("prick"));
  it("rides a balloon before falling", () => expect(reactionForDecor("🎈")).toBe("fly"));
  it("sniffs a flower", () => expect(reactionForDecor("🌻")).toBe("sniff"));
  it("accidentally breaks a plant which regrows", () => expect(reactionForDecor("🪴")).toBe("regrow"));
  it("ignores unsupported decorations", () => expect(reactionForDecor("unknown")).toBeNull());
});