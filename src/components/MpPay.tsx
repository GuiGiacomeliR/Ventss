import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Copy, CreditCard, LoaderCircle, QrCode, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import type { PixPayment } from "@/lib/mp-pix";
import { confirmMpOrder, createMpCheckout, recoverMpPix, type Purchase } from "@/utils/payments.functions";

/** Pix stays on-site; card details are collected only by Mercado Pago. */
export function MpPayButton({ purchase, companionId, back }: { purchase: Purchase; companionId?: string; back: string }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pix, setPix] = useState<PixPayment | null>(null);
  const [paid, setPaid] = useState(false);
  const [checking, setChecking] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const confirmed = useCallback(() => {
    setPaid(true);
    if (storageKey) localStorage.removeItem(storageKey);
    toast.success(t("vipPixConfirmed"));
    void qc.invalidateQueries();
  }, [qc, storageKey, t]);

  useEffect(() => {
    let active = true;
    setBusy(true);
    const restore = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const userId = data.session?.user.id;
        if (!active || !userId) return;
        const key = `ventss:pix:${userId}:${purchase}:${companionId ?? ""}`;
        setStorageKey(key);
        const orderId = localStorage.getItem(key);
        if (!orderId) return;
        const result = await recoverMpPix({ data: { orderId } });
        if (!active) return;
        if ("pix" in result) setPix(result.pix);
        else {
          localStorage.removeItem(key);
          if (result.status === "paid") {
            setPaid(true);
            void qc.invalidateQueries();
          }
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : t("vipPayFail"));
      } finally {
        if (active) setBusy(false);
      }
    };
    void restore();
    return () => { active = false; };
  }, [purchase, companionId, qc, t]);

  const expired = pix ? new Date(pix.expiresAt).getTime() <= now : false;
  useEffect(() => {
    if (!pix || paid) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [pix, paid]);

  useEffect(() => {
    if (!pix || paid) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = async () => {
      try {
        const result = await confirmMpOrder({ data: { orderId: pix.orderId } });
        if (stopped) return;
        if (result.status === "paid") { confirmed(); return; }
      } catch (e) {
        if (!stopped) setError(e instanceof Error ? e.message : t("vipPayFail"));
      }
      // Allow a brief grace period for a bank approval at expiry.
      if (!stopped && Date.now() < new Date(pix.expiresAt).getTime() + 60000) timer = setTimeout(check, 5000);
    };
    void check();
    return () => { stopped = true; if (timer) clearTimeout(timer); };
  }, [pix, paid, confirmed, t]);

  const go = async (paymentMethod: "pix" | "checkout") => {
    setBusy(true); setError(null);
    try {
      const r = await createMpCheckout({ data: { purchase, ...(companionId ? { companionId } : {}), origin: window.location.origin, back, paymentMethod } });
      if ("url" in r) { window.location.href = r.url; return; }
      if ("pix" in r) {
        setPix(r.pix); setNow(Date.now());
        if (storageKey) localStorage.setItem(storageKey, r.pix.orderId);
      } else setError(r.error);
    } catch (e) { setError(e instanceof Error ? e.message : t("vipPayFail")); }
    setBusy(false);
  };

  const checkNow = async () => {
    if (!pix || checking) return;
    setChecking(true); setError(null);
    try {
      const result = await confirmMpOrder({ data: { orderId: pix.orderId } });
      if (result.status === "paid") confirmed();
      else toast.info(t("vipPixWaiting"));
    } catch (e) { setError(e instanceof Error ? e.message : t("vipPayFail")); }
    finally { setChecking(false); }
  };

  const seconds = pix ? Math.max(0, Math.ceil((new Date(pix.expiresAt).getTime() - now) / 1000)) : 0;
  if (paid) return <p role="status" className="flex items-center justify-center gap-2 py-4 font-medium text-primary"><CheckCircle2 className="size-5" />{t("vipPixConfirmed")}</p>;

  return (
    <div className="min-w-0 space-y-3">
      {pix ? (
        <div className="space-y-3 text-center">
          <p className="font-semibold">Pix · {new Intl.NumberFormat(lang, { style: "currency", currency: "BRL" }).format(pix.amount)}</p>
          {!expired && <img src={`data:image/png;base64,${pix.qrBase64}`} alt={t("vipPixQr")} className="mx-auto aspect-square w-52 max-w-full rounded-lg" />}
          <p role="status" className="text-sm text-muted-foreground">{expired ? t("vipPixExpired") : `${t("vipPixExpires")} ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}</p>
          {!expired && <>
            <textarea readOnly aria-label={t("vipPixCode")} value={pix.code} rows={3} onFocus={(e) => e.currentTarget.select()} className="w-full resize-none rounded-lg border border-border bg-muted p-3 font-mono text-xs text-foreground" />
            <Button className="w-full" onClick={async () => {
              try { await navigator.clipboard.writeText(pix.code); toast.success(t("vipPixCopied")); }
              catch { toast.error(t("vipPixCopyFail")); }
            }}><Copy className="size-4" />{t("vipPixCopy")}</Button>
            <p className="text-sm text-muted-foreground">{t("vipPixBank")}</p>
          </>}
          <Button variant="outline" className="w-full" disabled={checking} onClick={checkNow}>
            {checking ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}{t("vipPixCheck")}
          </Button>
          {expired && <Button className="w-full" disabled={busy} onClick={() => go("pix")}><QrCode className="size-4" />{t("vipPixNew")}</Button>}
        </div>
      ) : <Button className="w-full" disabled={busy || !!error} onClick={() => go("pix")}>
        {busy ? <LoaderCircle className="size-4 animate-spin" /> : <QrCode className="size-4" />}{t("vipPixPay")}
      </Button>}
      {!pix && error && <Button variant="outline" className="w-full" disabled={busy} onClick={() => { setError(null); void go("pix"); }}><RefreshCw className="size-4" />{t("vipPixRetry")}</Button>}
      <Button variant="outline" className="h-auto min-h-10 w-full whitespace-normal" disabled={busy} onClick={() => go("checkout")}><CreditCard className="size-4 shrink-0" />{t("vipPixCard")}</Button>
      {error && <p role="alert" className="break-words rounded-lg border border-destructive/40 p-3 text-sm text-destructive">{t("vipPayFail")} {error}</p>}
    </div>
  );
}

/** After returning from Mercado Pago, confirms the order (Pix may take a moment) and refreshes data. */
export function MpReturnHandler() {
  const qc = useQueryClient();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("mp_order");
    if (!orderId) return;
    let tries = 0;
    let stop = false;
    const tick = async () => {
      if (stop) return;
      const r = await confirmMpOrder({ data: { orderId } }).catch(() => ({ status: "pending" as const }));
      if (r.status === "paid") {
        toast.success("Pagamento confirmado!");
        qc.invalidateQueries();
        params.delete("mp_order"); params.delete("status"); params.delete("collection_status");
        const q = params.toString();
        window.history.replaceState(null, "", `${window.location.pathname}${q ? `?${q}` : ""}`);
        return;
      }
      if (++tries < 40) setTimeout(tick, 5000);
    };
    tick();
    return () => { stop = true; };
  }, [qc]);
  return null;
}
