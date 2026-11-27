import { useState } from "react";
import { MpPayButton } from "@/components/MpPay";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { formatPrice } from "@/lib/vip";

/** Embedded card checkout for one companion; the webhook unlocks it after payment. */
export function CompanionCheckout({
  companion,
  onClose,
}: {
  companion: { id: string; name: string; cents: number } | null;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setError(null);
    onClose();
  };

  return (
    <Dialog open={!!companion} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("vipPayTitle")}</DialogTitle>
          <DialogDescription>
            {companion?.name} — {formatPrice(companion?.cents ?? 0, lang)}, {t("vipPayBody")}
          </DialogDescription>
        </DialogHeader>
        {companion &&
          (error ? (
            <p className="rounded-xl border border-destructive/40 p-3 text-sm text-destructive">{t("vipPayFail")}</p>
          ) : (
            <MpPayButton purchase="companion" companionId={companion.id} back="/chat?view=vip" />
          ))}
      </DialogContent>
    </Dialog>
  );
}

