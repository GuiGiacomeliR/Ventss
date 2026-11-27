import { GalleryCustomize } from "@/components/gallery/GalleryCustomize";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CreditCard, Crown, Gift, Hand, Loader2, MessageCircle, PawPrint, Trash2, UserRoundPlus } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CompanionDetail } from "./CompanionDetail";
import { CompanionCheckout } from "./CompanionCheckout";
import { CompanionSprite } from "./CompanionSprite";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  cleanDraft,
  companionsQuery,
  PRICE_CENTS,
  GALLERY_PRICE_CENTS,
  formatPrice,
  isUnlocked,
  LIMITS,
  type Companion,
  type CompanionGender,
  type CompanionKind,
} from "@/lib/vip";

const EMPTY = { name: "", species: "", age: "", gender: "" as CompanionGender | "", appearance: "", personality: "", interests: "" };

export function VipView({ userId, paidId }: { userId: string; paidId?: string }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  // Right after checkout, check every 2s (for up to 1 min) until the payment confirmation arrives.
  const [waitingSince] = useState(() => (paidId ? Date.now() : 0));
  const companions = useQuery({
    ...companionsQuery(userId),
    refetchInterval: (q) => {
      if (!paidId || Date.now() - waitingSince > 60_000) return false;
      const c = (q.state.data as Companion[] | undefined)?.find((x) => x.id === paidId);
      return c && c.status === "pending" ? 2000 : false;
    },
  });
  const [paying, setPaying] = useState<{ id: string; name: string; cents: number } | null>(null);
  const [choice, setChoice] = useState<CompanionKind | "bundle" | null>(null);
  // In the bundle, the pet is filled in first, then the friend.
  const [bundlePet, setBundlePet] = useState<typeof EMPTY | null>(null);
  const kind: CompanionKind | null = choice === "bundle" ? (bundlePet ? "friend" : "animal") : choice;
  const setKind = (k: CompanionKind | "bundle" | null) => { setChoice(k); setBundlePet(null); setDraft(EMPTY); };
  const [draft, setDraft] = useState(EMPTY);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const list = (companions.data ?? []).filter((c) => !c.deleted_at);
  const [openId, setOpenId] = useState<string | null>(null);
  const totalCents = choice === "bundle" ? PRICE_CENTS.bundle : kind ? PRICE_CENTS[kind] : 0;
  const price = formatPrice(totalCents, lang);
  const payInfo = (c: Companion) => {
    const pair = c.bundle_id ? list.filter((x) => x.bundle_id === c.bundle_id) : [c];
    return { id: c.id, name: pair.map((x) => x.name).join(" + "), cents: c.bundle_id ? PRICE_CENTS.bundle : c.price_cents };
  };

  const set = (k: Exclude<keyof typeof EMPTY, "gender">) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      toast.error(t("vipNameRequired"));
      return;
    }
    if (choice === "bundle" && !bundlePet) {
      setBundlePet(draft);
      setDraft(EMPTY);
      return;
    }
    setConfirming(true);
  };

  const create = async () => {
    if (!kind) return;
    const bundleId = choice === "bundle" ? crypto.randomUUID() : null;
    const rows = (bundlePet ? [cleanDraft({ kind: "animal", ...bundlePet }, bundleId), cleanDraft({ kind: "friend", ...draft }, bundleId)] : [cleanDraft({ kind, ...draft })])
      .filter((r) => r !== null)
      .map((r) => ({ ...r, user_id: userId }));
    if (!rows.length) return;
    setSaving(true);
    const { data: inserted, error } = await supabase.from("companions").insert(rows).select();
    const created = inserted?.[inserted.length - 1];
    setSaving(false);
    setConfirming(false);
    if (error || !inserted || !created) {
      toast.error(t("vipFail"));
      return;
    }
    setKind(null);
    qc.setQueryData(companionsQuery(userId).queryKey, (old: Companion[] | undefined) => [...inserted, ...(old ?? [])]);
    setPaying({ id: created.id, name: inserted.map((c) => c.name).join(" + "), cents: totalCents });
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("companions").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    if (error) {
      toast.error(t("vipFail"));
      return;
    }
    qc.invalidateQueries({ queryKey: companionsQuery(userId).queryKey });
  };

  const justPaid = paidId ? list.find((c) => c.id === paidId) : undefined;
  const justPaidStatus = justPaid?.status;
  useEffect(() => {
    if (justPaidStatus === "paid") toast.success(t("vipCreated"));
  }, [justPaidStatus, t]);
  const open = openId ? list.find((c) => c.id === openId && isUnlocked(c)) : undefined;
  if (open) return <CompanionDetail companion={open} userId={userId} onBack={() => setOpenId(null)} />;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <div className="flex items-center gap-2">
          <Crown className="size-6 text-primary" />
          <h1 className="font-display text-2xl font-medium">{t("vipTitle")}</h1>
        </div>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">{t("vipDesc")}</p>

        {!kind ? (
          <section>
            <h2 className="mb-3 text-sm font-medium text-muted-foreground">{t("vipChoose")}</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  { k: "animal", Icon: PawPrint, title: t("vipAnimal"), desc: t("vipAnimalDesc"), cents: PRICE_CENTS.animal },
                  { k: "friend", Icon: UserRoundPlus, title: t("vipFriend"), desc: t("vipFriendDesc"), cents: PRICE_CENTS.friend },
                  { k: "bundle", Icon: Gift, title: t("vipBundle"), desc: t("vipBundleDesc"), cents: PRICE_CENTS.bundle },
                ] as const
              ).map(({ k, Icon, title, desc, cents }) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className="group flex flex-col items-start gap-3 rounded-2xl border border-border bg-card/50 p-5 text-left transition-colors hover:border-primary/50 hover:bg-card"
                >
                  <span className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground shadow-ember">
                    <Icon className="size-5" />
                  </span>
                  <span className="font-display text-lg font-medium">{title}</span>
                  <span className="text-sm text-muted-foreground">{desc}</span>
                  <span className="mt-auto rounded-full border border-primary/40 px-3 py-1 text-sm font-medium text-primary">
                    {formatPrice(cents, lang)}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/50 p-5">
              <span className="text-sm text-muted-foreground">{formatPrice(GALLERY_PRICE_CENTS, lang)}</span>
              <GalleryCustomize userId={userId} />
            </div>
          </section>
        ) : (
          <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-card/50 p-5">
            <div className="flex items-center justify-between gap-3">
              <button type="button" onClick={() => setKind(null)} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft className="size-4" /> {t("vipBack")}
              </button>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                {kind === "animal" ? <PawPrint className="size-4 text-primary" /> : <UserRoundPlus className="size-4 text-primary" />}
                {choice === "bundle" && `${t("vipBundle")} ${bundlePet ? 2 : 1}/2 · `}
                {kind === "animal" ? t("vipAnimal") : t("vipFriend")}
              </span>
            </div>
            <div className={cn("grid gap-4", kind === "animal" && "sm:grid-cols-2")}>
              <div className="space-y-1.5">
                <Label htmlFor="vip-name">{t("vipName")}</Label>
                <Input id="vip-name" value={draft.name} onChange={set("name")} maxLength={LIMITS.name} placeholder={t("vipNamePh")} required />
              </div>
              {kind === "animal" && (
                <div className="space-y-1.5">
                  <Label htmlFor="vip-species">{t("vipSpecies")}</Label>
                  <Input id="vip-species" value={draft.species} onChange={set("species")} maxLength={LIMITS.species} placeholder={t("vipSpeciesPh")} />
                </div>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
              <div className="space-y-1.5">
                <Label htmlFor="vip-age">{t("vipAge")}</Label>
                <Input id="vip-age" type="number" inputMode="numeric" min={0} max={LIMITS.age} value={draft.age} onChange={set("age")} placeholder={t("vipAgePh")} />
              </div>
              <fieldset className="space-y-1.5">
                <legend className="text-sm font-medium leading-none">{t("vipGender")}</legend>
                <div className="flex flex-wrap gap-2 pt-1.5">
                  {(
                    [
                      ["female", kind === "animal" ? t("vipGenderPetFemale") : t("vipGenderFemale")],
                      ["male", kind === "animal" ? t("vipGenderPetMale") : t("vipGenderMale")],
                      ["other", t("vipGenderOther")],
                    ] as const
                  ).map(([g, label]) => (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={draft.gender === g}
                      onClick={() => setDraft((d) => ({ ...d, gender: d.gender === g ? "" : g }))}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                        draft.gender === g ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vip-appearance">{t("vipAppearance")}</Label>
              <Textarea id="vip-appearance" value={draft.appearance} onChange={set("appearance")} maxLength={LIMITS.text} rows={2}
                placeholder={kind === "animal" ? t("vipAppearancePhAnimal") : t("vipAppearancePhFriend")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vip-personality">{t("vipPersonality")}</Label>
              <Textarea id="vip-personality" value={draft.personality} onChange={set("personality")} maxLength={LIMITS.text} rows={2} placeholder={t("vipPersonalityPh")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vip-interests">{t("vipInterests")}</Label>
              <Textarea id="vip-interests" value={draft.interests} onChange={set("interests")} maxLength={LIMITS.text} rows={2} placeholder={t("vipInterestsPh")} />
            </div>
            <button type="submit" className="w-full rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-ember transition-opacity hover:opacity-90">
              {choice === "bundle" && !bundlePet ? t("vipBundleNext") : `${t("vipCreate")} ${price}`}
            </button>
          </form>
        )}

        <section className="mt-10">
          <h2 className="mb-4 font-display text-xl font-medium">{t("vipYours")}</h2>
          {list.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{t("vipEmpty")}</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {list.map((c) => (
                <li key={c.id} className="flex flex-col gap-2 rounded-2xl border border-border bg-card/40 p-4">
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => (isUnlocked(c) ? setOpenId(c.id) : setPaying(payInfo(c)))} aria-label={`${t("vipOpen")} ${c.name}`} className="shrink-0">
                      <CompanionSprite companion={c} userId={userId} className="size-14 rounded-2xl" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{c.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {[c.kind === "animal" ? c.species || t("vipAnimal") : t("vipFriend"), c.age != null ? `${c.age} ${c.age === 1 ? t("vipYear") : t("vipYears")}` : ""]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <button onClick={() => remove(c.id)} aria-label={t("vipDelete")} title={t("vipDelete")} className="rounded-full p-2 text-muted-foreground hover:bg-accent hover:text-destructive">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  {[
                    [t("vipAppearance"), c.appearance],
                    [t("vipPersonality"), c.personality],
                    [t("vipInterests"), c.interests],
                  ]
                    .filter(([, v]) => v)
                    .map(([label, v]) => (
                      <p key={label} className="text-sm">
                        <span className="text-muted-foreground">{label}: </span>
                        {v}
                      </p>
                    ))}
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">
                      {c.bundle_id ? `${t("vipBundle")} ${formatPrice(PRICE_CENTS.bundle, lang, c.currency)}` : formatPrice(c.price_cents, lang, c.currency)} ·{" "}
                      {c.status === "paid" ? t("vipPaid") : c.status === "pending" ? t("vipPending") : t("vipPrototype")}
                    </span>
                    {!isUnlocked(c) ? (
                      c.id === paidId && Date.now() - waitingSince < 60_000 ? (
                        <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Loader2 className="size-3.5 animate-spin" /> {t("vipConfirmingPay")}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPaying(payInfo(c))}
                          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground shadow-ember hover:opacity-90"
                        >
                          <CreditCard className="size-3.5" /> {t("vipPay")}
                        </button>
                      )
                    ) : (
                    <button
                      type="button"
                      onClick={() => setOpenId(c.id)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground shadow-ember hover:opacity-90"
                    >
                      {c.kind === "animal" ? <Hand className="size-3.5" /> : <MessageCircle className="size-3.5" />}
                      {c.kind === "animal" ? t("vipCare") : t("vipTalk")}
                    </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <CompanionCheckout companion={paying} onClose={() => { setPaying(null); qc.invalidateQueries({ queryKey: companionsQuery(userId).queryKey }); }} />

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("vipConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("vipConfirmBody")}</AlertDialogDescription>
          </AlertDialogHeader>
          <p className="text-sm">
            <span className="font-medium">{[bundlePet?.name.trim(), draft.name.trim()].filter(Boolean).join(" + ")}</span> — {price}
          </p>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("vipCancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); void create(); }} disabled={saving}>
              {t("vipConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
