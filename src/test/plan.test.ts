import { describe, expect, it } from "vitest";
import { canSendMore, conversationsLeft, isUnlimited, modelFor, UNLIMITED_PRICE_CENTS } from "@/lib/plan";

describe("plans", () => {
  it("Ilimitado costs R$ 20", () => expect(UNLIMITED_PRICE_CENTS).toBe(2000));
  it("free gets 5 conversations per month, renewing each month", () => {
    const now = new Date(2026, 10, 23);
    const thisMonth = Array(5).fill(new Date(2026, 10, 2).toISOString());
    expect(conversationsLeft(thisMonth, now)).toBe(0);
    expect(conversationsLeft(Array(5).fill(new Date(2026, 9, 20).toISOString()), now)).toBe(5);
  });
  it("free allows 20 messages per conversation", () => {
    expect(canSendMore(19, false)).toBe(true);
    expect(canSendMore(20, false)).toBe(false);
    expect(canSendMore(500, true)).toBe(true);
  });
  it("Ilimitado uses the better model", () => expect(modelFor(true)).not.toBe(modelFor(false)));
  it("active subscription counts, expired cancel does not", () => {
    expect(isUnlimited({ status: "active", current_period_end: null, price_id: "unlimited_monthly_brl" })).toBe(true);
    expect(isUnlimited({ status: "canceled", current_period_end: "2000-01-01", price_id: "unlimited_monthly_brl" })).toBe(false);
  });
});
