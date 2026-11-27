import { useState } from "react";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { MpPayButton } from "@/components/MpPay";
import { Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { isUnlimited } from "@/lib/plan";

export const planQuery = (userId: string) =>
  queryOptions({
    queryKey: ["plan", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("subscriptions")
        .select("status, current_period_end, price_id")
        .eq("user_id", userId)
        .order("current_period_end", { ascending: false })
        .limit(1)
        .maybeSingle();
      return { unlimited: isUnlimited(data) };
    },
  });

export function usePlan(userId: string) {
  return useQuery({ ...planQuery(userId), refetchInterval: (q) => (q.state.data?.unlimited ? false : 15000) }).data?.unlimited ?? false;
}

export function PlanDialog({ open, onOpenChange, reason, unlimited }: {
  open: boolean; onOpenChange: (o: boolean) => void; reason?: string | null; unlimited: boolean;
}) {
  const { t } = useI18n();
  const [paying, setPaying] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setPaying(false); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Sparkles className="size-5 text-primary" /> {t("vipPlanTitle")}</DialogTitle>
          <DialogDescription>{t("vipPlanBody")}</DialogDescription>
        </DialogHeader>
        {reason && <p className="rounded-xl border border-primary/40 bg-primary/10 p-3 text-sm">{reason}</p>}
        {unlimited ? (
          <div className="space-y-3">
            <p className="font-medium">{t("vipPlanActive")}</p>
          </div>
        ) : paying ? (
          <MpPayButton purchase="unlimited" back="/chat" />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{t("vipPlanFree")}</p>
            <Button className="w-full" onClick={() => setPaying(true)}>{t("vipPlanSubscribe")}</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

