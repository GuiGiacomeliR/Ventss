import { useCallback, useEffect, useState } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { MpPayButton } from "@/components/MpPay";
import { ImagePlus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n, type TKey } from "@/lib/i18n";
import { otherTheme, PICKABLE_THEMES } from "@/lib/gallery";
import { formatPrice, GALLERY_PRICE_CENTS } from "@/lib/vip";

export type UserPhoto = { id: string; path: string; url: string };

export const galleryCustomQuery = (userId: string) =>
  queryOptions({
    queryKey: ["gallery-custom", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("gallery_custom").select("status, themes, created_at, paid_until").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      // Monthly access: after paid_until the tab locks again until the next payment.
      if (data?.status === "paid" && data.paid_until && new Date(data.paid_until).getTime() <= Date.now()) return { ...data, status: "expired" };
      return data;
    },
  });

export const galleryPhotosQuery = (userId: string, enabled: boolean) =>
  queryOptions({
    queryKey: ["gallery-photos", userId],
    enabled,
    staleTime: 50 * 60 * 1000,
    queryFn: async (): Promise<UserPhoto[]> => {
      const { data, error } = await supabase.from("gallery_photos").select("id, path").order("created_at");
      if (error) throw error;
      if (!data.length) return [];
      const { data: signed } = await supabase.storage.from("gallery-photos").createSignedUrls(data.map((d) => d.path), 3600);
      return data.map((d, i) => ({ ...d, url: signed?.[i]?.signedUrl ?? "" })).filter((p) => p.url);
    },
  });

const THEME_KEY: Record<string, TKey> = {
  espacos: "vipThemeEspacos", natureza: "vipThemeNatureza", agua: "vipThemeAgua", animais: "vipThemeAnimais", ceu: "vipThemeCeu",
};

/** "Personalizar Imgs" button + dialog: pay R$ 85 once, then pick themes and upload own photos. */
export function GalleryCustomize({ userId }: { userId: string }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [uploading, setUploading] = useState(false);
  const custom = useQuery({
    ...galleryCustomQuery(userId),
    // Right after checkout, wait for the payment confirmation.
    refetchInterval: (q) => {
      const d = q.state.data as { status: string; created_at: string } | null | undefined;
      return d?.status === "pending" && Date.now() - new Date(d.created_at).getTime() < 30 * 60_000 ? 3000 : false;
    },
  });
  const paid = custom.data?.status === "paid";
  const photos = useQuery(galleryPhotosQuery(userId, paid));
  const themes = custom.data?.themes ?? [];

  const toggleTheme = async (theme: string) => {
    const next = themes.includes(theme) ? themes.filter((x) => x !== theme) : [...themes, theme];
    const { error } = await supabase.from("gallery_custom").update({ themes: next }).eq("user_id", userId);
    if (error) { toast.error(t("saveFail")); return; }
    qc.invalidateQueries({ queryKey: galleryCustomQuery(userId).queryKey });
  };

  const other = otherTheme(themes);
  const [otherOn, setOtherOn] = useState(false);
  const [otherText, setOtherText] = useState("");
  useEffect(() => { if (other !== null) { setOtherOn(true); setOtherText(other); } }, [other]);
  const saveOther = async (text: string | null) => {
    const next = [...themes.filter((x) => !x.startsWith("other:")), ...(text && text.trim() ? [`other:${text.trim().slice(0, 80)}`] : [])];
    const { error } = await supabase.from("gallery_custom").update({ themes: next }).eq("user_id", userId);
    if (error) { toast.error(t("saveFail")); return; }
    qc.invalidateQueries({ queryKey: galleryCustomQuery(userId).queryKey });
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files).slice(0, 20)) {
        if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) { toast.error(t("photoTooBig")); continue; }
        const path = `${userId}/${crypto.randomUUID()}.${(file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")}`;
        const up = await supabase.storage.from("gallery-photos").upload(path, file, { contentType: file.type });
        if (up.error) { toast.error(t("saveFail")); continue; }
        const { error } = await supabase.from("gallery_photos").insert({ user_id: userId, path });
        if (error) toast.error(t("saveFail"));
      }
    } finally {
      setUploading(false);
      qc.invalidateQueries({ queryKey: ["gallery-photos", userId] });
    }
  };

  const [making, setMaking] = useState(false);
  const makeMore = async () => {
    setMaking(true);
    let made = 0;
    try {
      const { data: sess } = await supabase.auth.getSession();
      for (let i = 0; i < 4; i++) {
        const res = await fetch("/api/gallery-generate", { method: "POST", headers: { Authorization: `Bearer ${sess.session?.access_token ?? ""}` } });
        const json = (await res.json().catch(() => ({}))) as { image?: string; error?: string };
        if (!res.ok || !json.image) { if (json.error === "no_themes") toast.error(t("vipImgsNeedThemes")); break; }
        const blob = await (await fetch(json.image)).blob();
        const path = `${userId}/ai-${crypto.randomUUID()}.jpg`;
        const up = await supabase.storage.from("gallery-photos").upload(path, blob, { contentType: "image/jpeg" });
        if (up.error) break;
        if (!(await supabase.from("gallery_photos").insert({ user_id: userId, path })).error) made++;
        qc.invalidateQueries({ queryKey: ["gallery-photos", userId] });
      }
    } finally {
      setMaking(false);
      if (made === 0) toast.error(t("vipImgsMakeFail")); else toast.success(t("vipImgsMade"));
    }
  };

  const remove = async (p: UserPhoto) => {
    await supabase.storage.from("gallery-photos").remove([p.path]);
    await supabase.from("gallery_photos").delete().eq("id", p.id);
    qc.invalidateQueries({ queryKey: ["gallery-photos", userId] });
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-2">
        <Sparkles className="size-4" /> {t("vipImgsCustomize")}
      </Button>
      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setPaying(false); qc.invalidateQueries({ queryKey: galleryCustomQuery(userId).queryKey }); } }}>
        <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("vipImgsCustomize")}</DialogTitle>
            <DialogDescription>{t("vipImgsDesc")}</DialogDescription>
          </DialogHeader>
          {!paid ? (
            paying ? (
              <GalleryCardForm />
            ) : custom.data?.status === "pending" && custom.isFetching ? (
              <p className="text-sm text-muted-foreground">{t("vipConfirmingPay")}</p>
            ) : (
              <Button onClick={() => setPaying(true)}>
                {t("vipImgsUnlock")} {formatPrice(GALLERY_PRICE_CENTS, lang)}
              </Button>
            )
          ) : (
            <div className="space-y-6">
              <section>
                <h3 className="font-medium">{t("vipImgsThemes")}</h3>
                <p className="mb-3 text-xs text-muted-foreground">{t("vipImgsThemesHint")}</p>
                <div className="grid grid-cols-2 gap-2">
                  {PICKABLE_THEMES.map((th) => (
                    <label key={th} className="flex cursor-pointer items-center gap-2 rounded-xl border border-border p-3 text-sm">
                      <Checkbox checked={themes.includes(th)} onCheckedChange={() => toggleTheme(th)} />
                      {t(THEME_KEY[th] ?? "vipThemeNatureza")}
                    </label>
                  ))}
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border p-3 text-sm">
                    <Checkbox
                      checked={otherOn}
                      onCheckedChange={(v) => { setOtherOn(!!v); if (!v) { setOtherText(""); saveOther(null); } }}
                    />
                    {t("genderOther")}
                  </label>
                </div>
                {otherOn && (
                  <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); saveOther(otherText); }}>
                    <Input value={otherText} maxLength={80} onChange={(e) => setOtherText(e.target.value)} placeholder={t("vipImgsOtherHint")} />
                    <Button type="submit" size="sm">{t("vipSave")}</Button>
                  </form>
                )}
              </section>
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-medium">{t("vipImgsPhotos")}</h3>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-sm text-primary-foreground">
                    <ImagePlus className="size-4" /> {uploading ? t("saving") : t("vipImgsAdd")}
                    <input type="file" accept="image/*" multiple className="hidden" disabled={uploading} onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
                  </label>
                </div>
                <Button type="button" variant="outline" size="sm" className="mb-3 w-full gap-2" disabled={making} onClick={makeMore}>
                  <Sparkles className="size-4" /> {making ? t("vipImgsMaking") : t("vipImgsMake")}
                </Button>
                <div className="grid grid-cols-3 gap-2">
                  {(photos.data ?? []).map((p) => (
                    <div key={p.id} className="group relative aspect-square overflow-hidden rounded-xl border border-border">
                      <img src={p.url} alt="" className="size-full object-cover" />
                      <button onClick={() => remove(p)} aria-label={t("vipDelete")} className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-background/80 text-destructive">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function GalleryCardForm() {
  return <MpPayButton purchase="gallery" back="/chat?view=imgs" />;
}
