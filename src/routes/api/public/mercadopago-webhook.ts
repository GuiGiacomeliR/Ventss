import { createFileRoute } from "@tanstack/react-router";

/** Unsigned trigger from Mercado Pago: the payment is re-read through the gateway before anything is granted. */
export const Route = createFileRoute("/api/public/mercadopago-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        let body: { type?: string; data?: { id?: string | number } } = {};
        try { body = await request.json(); } catch { /* query-only form */ }
        const type = url.searchParams.get("type") ?? url.searchParams.get("topic") ?? body.type;
        const id = String(url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? body.data?.id ?? "");
        if (type !== "payment" || !/^\d+$/.test(id)) return new Response("ok");
        try {
          const { confirmPayment } = await import("@/lib/mercadopago.server");
          await confirmPayment(id);
          return new Response("ok");
        } catch (e) {
          const msg = e instanceof Error ? e.message : "";
          if (msg.includes("[404]")) return new Response("ok");
          console.error("Mercado Pago webhook error:", e);
          return new Response("error", { status: 500 });
        }
      },
    },
  },
});
