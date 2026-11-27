import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { companionsQuery } from "@/lib/vip";
import { CompanionSprite } from "./CompanionSprite";

/** Deleted VIP pets/friends shown in the Hide tab: restore or delete forever. */
export function HiddenCompanions({ userId }: { userId: string }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const q = useQuery(companionsQuery(userId));
  const gone = (q.data ?? []).filter((c) => c.deleted_at);
  const refresh = () => qc.invalidateQueries({ queryKey: companionsQuery(userId).queryKey });
  const restore = async (id: string) => {
    const { error } = await supabase.from("companions").update({ deleted_at: null }).eq("id", id);
    if (error) toast.error(t("vipFail")); else refresh();
  };
  const forever = async (id: string) => {
    const { error } = await supabase.from("companions").delete().eq("id", id);
    if (error) toast.error(t("vipFail")); else refresh();
  };
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl font-medium">{t("vipHiddenList")}</h2>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">{t("vipHiddenDesc")}</p>
      {gone.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{t("vipHiddenEmpty")}</p>
      ) : (
      <ul className="space-y-2">
        {gone.map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card/40 px-4 py-3">
            <CompanionSprite companion={c} userId={userId} className="size-10 rounded-xl" />
            <span className="min-w-0 flex-1 truncate text-sm">{c.name}</span>
            <button onClick={() => restore(c.id)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-primary hover:bg-accent">
              <RotateCcw className="size-3.5" /> {t("restore")}
            </button>
            <button onClick={() => forever(c.id)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-destructive hover:bg-accent">
              <Trash2 className="size-3.5" /> {t("deleteForever")}
            </button>
          </li>
        ))}
      </ul>
      )}
    </section>
  );
}
