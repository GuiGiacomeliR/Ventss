import { z } from "zod";

export type PixPayment = {
  orderId: string;
  code: string;
  qrBase64: string;
  expiresAt: string;
  amount: number;
};

const paymentSchema = z.object({
  status: z.string(),
  currency_id: z.literal("BRL"),
  transaction_amount: z.number().positive(),
  external_reference: z.string(),
  date_of_expiration: z.string().datetime({ offset: true }),
  point_of_interaction: z.object({
    transaction_data: z.object({
      qr_code: z.string().min(1),
      qr_code_base64: z.string().min(1).regex(/^[A-Za-z0-9+/=]+$/),
    }),
  }),
});

/** Only display a provider-issued Pix for this exact server-priced order. */
export function readPixPayment(value: unknown, orderId: string, amount: number): PixPayment {
  const p = paymentSchema.parse(value);
  if (p.external_reference !== orderId || Math.abs(p.transaction_amount - amount) > 0.001) {
    throw new Error("Pix payment does not match this order");
  }
  if (p.status !== "pending") throw new Error(`Pix payment status: ${p.status}`);
  return {
    orderId, amount, code: p.point_of_interaction.transaction_data.qr_code,
    qrBase64: p.point_of_interaction.transaction_data.qr_code_base64,
    expiresAt: p.date_of_expiration,
  };
}