import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { skipXpFor } from "@/lib/companion-levels";
import { readPixPayment, type PixPayment } from "@/lib/mp-pix";

export type Purchase = "companion" | "gallery" | "skip" | "unlimited";
const TITLES: Record<Purchase, string> = {
  companion: "Ventss VIP", gallery: "Ventss — Personalizar Imgs (30 dias)", skip: "Ventss — Pular nível", unlimited: "Ventss Ilimitado (30 dias)",
};

/** Creates an order with a server-side price and returns the Mercado Pago checkout link (cards, Pix, boleto). */
export const createMpCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { purchase: Purchase; companionId?: string; origin: string; back: string; paymentMethod?: "pix" | "checkout" }) => {
    if (!["companion", "gallery", "skip", "unlimited"].includes(d.purchase)) throw new Error("Invalid purchase");
    if (d.companionId !== undefined && !/^[0-9a-f-]{36}$/i.test(d.companionId)) throw new Error("Invalid companion");
    if (typeof d.origin !== "string" || d.origin.length > 200) throw new Error("Invalid origin");
    if (!/^\/chat(\?[a-z=&_-]*)?$/.test(d.back)) throw new Error("Invalid back path");
    if (d.paymentMethod !== undefined && !["pix", "checkout"].includes(d.paymentMethod)) throw new Error("Invalid payment method");
    return d;
  })
  .handler(async ({ data, context }): Promise<{ url: string } | { pix: PixPayment } | { error: string }> => {
    const { supabase, userId } = context;
    const { mercadopago, siteOrigin, priceCentsFor } = await import("@/lib/mercadopago.server");
    const email = context.claims["email"];
    if (data.paymentMethod === "pix" && (typeof email !== "string" || !email.includes("@"))) return { error: "Pix requires your account email" };
    let cents: number;
    let companionId: string | null = null;
    if (data.purchase === "companion" || data.purchase === "skip") {
      const { data: c } = await supabase.from("companions").select("id, status, kind, bundle_id, xp").eq("id", data.companionId ?? "").maybeSingle();
      if (!c) return { error: "not_found" };
      if (data.purchase === "companion" && c.status !== "pending") return { error: "already_paid" };
      if (data.purchase === "skip" && (c.status !== "paid" || c.xp >= skipXpFor(c.kind))) return { error: "already_level" };
      companionId = c.id;
      cents = priceCentsFor(data.purchase, c.kind, !!c.bundle_id);
    } else if (data.purchase === "gallery") {
      const { data: row } = await supabase.from("gallery_custom").select("status, paid_until").eq("user_id", userId).maybeSingle();
      if (row?.status === "paid" && (!row.paid_until || new Date(row.paid_until).getTime() > Date.now() + 3 * 86400000)) return { error: "already_paid" };
      if (!row) {
        const { error: insertError } = await supabase.from("gallery_custom").insert({ user_id: userId });
        if (insertError) return { error: insertError.message };
      }
      cents = priceCentsFor("gallery");
    } else cents = priceCentsFor("unlimited");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const amount = cents / 100;
    const { data: order, error } = await supabaseAdmin.from("mp_orders")
      .insert({ user_id: userId, purchase: data.purchase, companion_id: companionId, amount, currency: "BRL" }).select("id").single();
    if (error || !order) return { error: error?.message ?? "order_failed" };
    const { site, hook } = siteOrigin(data.origin);
    const sep = data.back.includes("?") ? "&" : "?";
    const back = `${site}${data.back}${sep}mp_order=${order.id}`;
    try {
      if (data.paymentMethod === "pix") {
        const payment = await mercadopago("v1/payments", {
          method: "POST",
          idempotencyKey: `pix-${order.id}-1`,
          body: {
            transaction_amount: amount,
            payment_method_id: "pix",
            description: TITLES[data.purchase],
            external_reference: order.id,
            notification_url: hook,
            payer: { email },
            date_of_expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
          },
        });
        return { pix: readPixPayment(payment, order.id, amount) };
      }
      const pref = await mercadopago("checkout/preferences", {
        method: "POST",
        body: {
          items: [{ title: TITLES[data.purchase], quantity: 1, unit_price: amount, currency_id: "BRL" }],
          external_reference: order.id,
          notification_url: hook,
          back_urls: { success: back, pending: back, failure: back },
          auto_return: "approved",
        },
      });
      return { url: pref.init_point };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "checkout_failed" };
    }
  });

/** Recover only the signed-in owner's pending Pix after a reload; never creates a payment. */
export const recoverMpPix = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { orderId: string }) => {
    if (!/^[0-9a-f-]{36}$/i.test(d.orderId)) throw new Error("Invalid order");
    return d;
  })
  .handler(async ({ data, context }): Promise<{ pix: PixPayment } | { status: "paid" | "unavailable" }> => {
    const { data: order, error } = await context.supabase.from("mp_orders").select("id, status, amount")
      .eq("id", data.orderId).eq("user_id", context.userId).maybeSingle();
    if (error) throw error;
    if (!order) return { status: "unavailable" };
    if (order.status === "paid") return { status: "paid" };
    const { mercadopago, confirmPayment } = await import("@/lib/mercadopago.server");
    const result = await mercadopago(`v1/payments/search?external_reference=${order.id}&sort=date_created&criteria=desc`);
    const payment = (result.results ?? []).find((p: { payment_method_id?: string }) => p.payment_method_id === "pix");
    if (!payment) return { status: "unavailable" };
    if (payment.status === "approved" && await confirmPayment(String(payment.id))) return { status: "paid" };
    if (payment.status !== "pending" || new Date(payment.date_of_expiration).getTime() <= Date.now()) return { status: "unavailable" };
    const full = await mercadopago(`v1/payments/${String(payment.id)}`);
    return { pix: readPixPayment(full, order.id, Number(order.amount)) };
  });

/** Return-page check: looks up the order's payments and confirms an approved one. */
export const confirmMpOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { orderId: string }) => {
    if (!/^[0-9a-f-]{36}$/i.test(d.orderId)) throw new Error("Invalid order");
    return d;
  })
  .handler(async ({ data, context }): Promise<{ status: "paid" | "pending" }> => {
    const { data: order } = await context.supabase.from("mp_orders").select("id, status").eq("id", data.orderId).maybeSingle();
    if (!order) return { status: "pending" };
    if (order.status === "paid") return { status: "paid" };
    const { mercadopago, confirmPayment } = await import("@/lib/mercadopago.server");
    const r = await mercadopago(`v1/payments/search?external_reference=${order.id}&sort=date_created&criteria=desc`);
    for (const p of r.results ?? []) {
      if (p.status === "approved" && (await confirmPayment(String(p.id)))) return { status: "paid" };
    }
    return { status: "pending" };
  });
