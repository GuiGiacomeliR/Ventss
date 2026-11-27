import { describe, expect, it } from "vitest";
import { readPixPayment } from "@/lib/mp-pix";

const payment = {
  status: "pending", currency_id: "BRL", transaction_amount: 20,
  external_reference: "order-1", date_of_expiration: "2026-11-27T13:00:00.000Z",
  point_of_interaction: { transaction_data: { qr_code: "000201-real-provider-code", qr_code_base64: "aGVsbG8=" } },
};

describe("in-site Mercado Pago Pix", () => {
  it("shows the provider's code for the R$20 order, not a manual Pix key", () => {
    expect(readPixPayment(payment, "order-1", 20)).toEqual({
      orderId: "order-1", amount: 20, code: "000201-real-provider-code", qrBase64: "aGVsbG8=", expiresAt: "2026-11-27T13:00:00.000Z",
    });
  });
  it("rejects a payment belonging to another order", () => {
    expect(() => readPixPayment(payment, "other-order", 20)).toThrow();
  });
  it("rejects an amount different from the server-priced R$20", () => {
    expect(() => readPixPayment({ ...payment, transaction_amount: 1 }, "order-1", 20)).toThrow();
  });
  it("rejects foreign currency", () => {
    expect(() => readPixPayment({ ...payment, currency_id: "USD" }, "order-1", 20)).toThrow();
  });
  it("does not display a cancelled or rejected payment as pending", () => {
    expect(() => readPixPayment({ ...payment, status: "cancelled" }, "order-1", 20)).toThrow();
    expect(() => readPixPayment({ ...payment, status: "rejected" }, "order-1", 20)).toThrow();
  });
});