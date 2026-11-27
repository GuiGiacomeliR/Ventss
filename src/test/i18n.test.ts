import { describe, expect, it } from "vitest";
import { translate } from "@/lib/i18n";
import { matchLanguage } from "@/lib/locales";

describe("languages", () => {
  it("uses the chosen language when translated", () => {
    expect(translate("es-MX", "home")).toBe("Home");
    expect(translate("es", "signOut")).toBe("Salir");
  });
  it("falls back to English UI for untranslated languages", () => {
    expect(translate("sw", "signOut")).toBe("Sign out");
  });
  it("maps browser locales to profile languages", () => {
    expect(matchLanguage("pt")).toBe("pt-BR");
    expect(matchLanguage("ja-JP")).toBe("ja");
    expect(matchLanguage("xx")).toBe("en");
  });
});
