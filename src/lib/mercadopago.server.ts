/** Mercado Pago (Checkout Pro) via the Lovable connector gateway. Server-only. */
import { PRICE_CENTS, GALLERY_PRICE_CENTS } from "@/lib/vip";
import { UNLIMITED_PRICE_CENTS, UNLIMITED_PRICE_ID } from "@/lib/plan";
import { SKIP_PRICE_CENTS, xpAfterSkip } from "@/lib/companion-levels";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/mercadopago";
export const UNLIMITED_DAYS = 30;
const ALLOWED_HOSTS = ["ventss.com.br", "www.ventss.com.br", "ventss.lovable.app"];
const PUBLISHED = "https://ventss.com.br";
const HOOK_LIVE = "https://project--50585899-dad8-42bc-8b83-058fde6c6cd9.lovable.app/api/public/mercadopago-webhook";
const HOOK_DEV = "https://project--50585899-dad8-42bc-8b83-058fde6c6cd9-dev.lovable.app/api/public/mercadopago-webhook";

export async function mercadopago(path: string, init: { method?: string; body?: unknown; idempotencyKey?: string } = {}) {
  const key = process.env["LOVABLE_API_KEY"];
  const conn = process.env["MERCADOPAGO_CONNECTION_KEY"];
  if (!key || !conn) throw new Error("Mercado Pago is not configured");
  const res = await fetch(`${GATEWAY_URL}/${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      "X-Connection-Api-Key": conn,
      "Content-Type": "application/json",
      ...(init.idempotencyKey ? { "X-Idempotency-Key": init.idempotencyKey } : {}),
    },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error(`Mercado Pago ${path} failed [${res.status}]: ${text}`);
    throw new Error(`Mercado Pago ${path} failed [${res.status}]: ${text}`);
  }
  return res.json();
}

export function siteOrigin(origin: string): { site: string; hook: string } {
  try {
    const u = new URL(origin);
    if (u.protocol === "https:" && ALLOWED_HOSTS.includes(u.host)) return { site: u.origin, hook: HOOK_LIVE };
  } catch { /* fallthrough */ }
  return { site: PUBLISHED, hook: HOOK_DEV };
}

export const priceCentsFor = (purchase: string, kind?: string, bundle?: boolean) =>
  purchase === "gallery" ? GALLERY_PRICE_CENTS
  : purchase === "skip" ? SKIP_PRICE_CENTS
  : purchase === "unlimited" ? UNLIMITED_PRICE_CENTS
  : bundle ? PRICE_CENTS.bundle : PRICE_CENTS[kind as "animal" | "friend"];

type Order = { id: string; user_id: string; purchase: string; companion_id: string | null; amount: number; currency: string; status: string; mp_payment_id: string | null };

/** Confirms one Mercado Pago payment; safe to call many times from webhook and return page. */
export async function confirmPayment(paymentId: string): Promise<boolean> {
  const p = await mercadopago(`v1/payments/${paymentId}`);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const orderId = String(p.external_reference ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return false;
  const { data: order } = await supabaseAdmin.from("mp_orders").select("*").eq("id", orderId).maybeSingle<Order>();
  if (!order) return false;
  if (p.status !== "approved") return order.status === "paid";
  if (p.currency_id !== order.currency || Math.abs(Number(p.transaction_amount) - Number(order.amount)) > 0.001) {
    console.error("Mercado Pago amount mismatch", orderId, paymentId);
    return false;
  }
  const { data: changed, error } = await supabaseAdmin.from("mp_orders")
    .update({ status: "paid", mp_payment_id: String(p.id), paid_at: new Date().toISOString() })
    .eq("id", orderId).eq("status", "pending").select("id");
  if (error) throw error;
  if (!changed?.length) return true; // already granted
  try {
    await grant(order, String(p.id));
  } catch (e) {
    // Undo so the webhook/return check retries instead of leaving a paid order with nothing granted.
    await supabaseAdmin.from("mp_orders").update({ status: "pending", mp_payment_id: null, paid_at: null }).eq("id", orderId);
    throw e;
  }
  return true;
}

async function grant(order: Order, paymentId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const now = new Date();
  if (order.purchase === "companion" && order.companion_id) {
    const { data: c } = await supabaseAdmin.from("companions").select("bundle_id").eq("id", order.companion_id).maybeSingle();
    const q = supabaseAdmin.from("companions")
      .update({ status: "paid", paid_at: now.toISOString(), payment_env: "mercadopago", payment_method: "mercadopago", checkout_session_id: paymentId })
      .eq("user_id", order.user_id);
    const { error } = await (c?.bundle_id ? q.eq("bundle_id", c.bundle_id) : q.eq("id", order.companion_id)).in("status", ["pending", "pix_review"]);
    if (error) throw error;
  } else if (order.purchase === "gallery") {
    // Monthly: each payment adds 30 days after any remaining time.
    const { data: g } = await supabaseAdmin.from("gallery_custom").select("status, paid_until").eq("user_id", order.user_id).maybeSingle();
    const prev = g?.status === "paid" && g.paid_until ? new Date(g.paid_until) : null;
    const until = new Date((prev && prev > now ? prev : now).getTime() + UNLIMITED_DAYS * 86400000);
    const { error } = await supabaseAdmin.from("gallery_custom")
      .upsert({ user_id: order.user_id, status: "paid", paid_at: now.toISOString(), paid_until: until.toISOString(), payment_env: "mercadopago", checkout_session_id: paymentId });
    if (error) throw error;
  } else if (order.purchase === "skip" && order.companion_id) {
    const { data: c } = await supabaseAdmin.from("companions").select("xp, kind, skip_sessions").eq("id", order.companion_id).maybeSingle();
    if (!c || c.skip_sessions.includes(paymentId)) return;
    const { error } = await supabaseAdmin.from("companions")
      .update({ xp: xpAfterSkip(c.kind, c.xp), skip_sessions: [...c.skip_sessions, paymentId] }).eq("id", order.companion_id);
    if (error) throw error;
  } else if (order.purchase === "unlimited") {
    // Each payment buys 30 days, stacked after any remaining paid time.
    const { data: last } = await supabaseAdmin.from("subscriptions").select("current_period_end")
      .eq("user_id", order.user_id).eq("price_id", UNLIMITED_PRICE_ID).order("current_period_end", { ascending: false }).limit(1).maybeSingle();
    const prevEnd = last?.current_period_end ? new Date(last.current_period_end) : null;
    const start = prevEnd && prevEnd > now ? prevEnd : now;
    const end = new Date(start.getTime() + UNLIMITED_DAYS * 86400000);
    const { error } = await supabaseAdmin.from("subscriptions").upsert({
      user_id: order.user_id, stripe_subscription_id: `mp_${paymentId}`, stripe_customer_id: "mercadopago",
      product_id: "mercadopago_unlimited", price_id: UNLIMITED_PRICE_ID, status: "active",
      current_period_start: start.toISOString(), current_period_end: end.toISOString(),
      cancel_at_period_end: true, environment: "mercadopago", updated_at: now.toISOString(),
    }, { onConflict: "stripe_subscription_id" });
    if (error) throw error;
  }
}
