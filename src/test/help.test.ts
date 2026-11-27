import { describe, expect, it } from "vitest";
import { HELP_EMAIL, HELP_PHONE } from "../components/HelpView";

describe("Help contact", () => {
  it("uses Brazil country code 55 and Cuiabá area code 65 for 99959-8884", () => {
    expect(HELP_PHONE).toBe("+5565999598884");
  });

  it("shows the official Ventss contact email", () => {
    expect(HELP_EMAIL).toBe("Ventss.official@gmail.com");
  });
});