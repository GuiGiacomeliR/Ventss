import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { cleanEdit, companionsQuery, LIMITS, type Companion, type CompanionGender } from "@/lib/vip";
import { forgetDrawing } from "./CompanionSprite";

/** Lets the owner change what they created (name, looks, personality…) after buying it. */
export function CompanionSettings({ companion, userId, header, onDone }: { companion: Companion; userId: string; header: React.ReactNode; onDone: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [draft, setDraft] = useState({
    name: companion.name,
    species: companion.species ?? "",
    age: companion.age != null ? String(companion.age) : "",
    gender: (companion.gender ?? "") as CompanionGender | "",
    appearance: companion.appearance,
    personality: companion.personality,
    interests: companion.interests,
  });
  const [redraw, setRedraw] = useState(false);
  const [saving, setSaving] = useState(false);
  const isPet = companion.kind === "animal";
  const set = (k: "name" | "species" | "age" | "appearance" | "personality" | "interests") => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const row = cleanEdit({ kind: companion.kind as "animal" | "friend", ...draft });
    if (!row) {
      toast.error(t("vipNameRequired"));
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("companions").update(redraw ? { ...row, image_path: null } : row).eq("id", companion.id);
    setSaving(false);
    if (error) {
      toast.error(t("vipFail"));
      return;
    }
    if (redraw) forgetDrawing(companion.id);
    qc.setQueryData<Companion[]>(companionsQuery(userId).queryKey, (old) =>
      (old ?? []).map((c) => (c.id === companion.id ? { ...c, ...row, ...(redraw && { image_path: null }) } : c)),
    );
    toast.success(t("vipSettingsSaved"));
    onDone();
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-xl px-4 py-6">
        {header}
        <p className="mt-4 text-sm text-muted-foreground">{t("vipSettingsDesc")}</p>
        <form onSubmit={save} className="mt-4 space-y-4 rounded-2xl border border-border bg-card/50 p-5">
          <div className={cn("grid gap-4", isPet && "sm:grid-cols-2")}>
            <div className="space-y-1.5">
              <Label htmlFor="cs-name">{t("vipName")}</Label>
              <Input id="cs-name" value={draft.name} onChange={set("name")} maxLength={LIMITS.name} required />
            </div>
            {isPet && (
              <div className="space-y-1.5">
                <Label htmlFor="cs-species">{t("vipSpecies")}</Label>
                <Input id="cs-species" value={draft.species} onChange={set("species")} maxLength={LIMITS.species} />
              </div>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
            <div className="space-y-1.5">
              <Label htmlFor="cs-age">{t("vipAge")}</Label>
              <Input id="cs-age" type="number" min={0} max={LIMITS.age} value={draft.age} onChange={set("age")} />
            </div>
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium leading-none">{t("vipGender")}</legend>
              <div className="flex flex-wrap gap-2 pt-1.5">
                {(
                  [
                    ["female", isPet ? t("vipGenderPetFemale") : t("vipGenderFemale")],
                    ["male", isPet ? t("vipGenderPetMale") : t("vipGenderMale")],
                    ["other", t("vipGenderOther")],
                  ] as const
                ).map(([g, label]) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={draft.gender === g}
                    onClick={() => setDraft((d) => ({ ...d, gender: d.gender === g ? "" : g }))}
                    className={cn("rounded-full border px-3.5 py-1.5 text-sm transition-colors", draft.gender === g ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent")}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
          {(["appearance", "personality", "interests"] as const).map((k) => (
            <div key={k} className="space-y-1.5">
              <Label htmlFor={`cs-${k}`}>{t(k === "appearance" ? "vipAppearance" : k === "personality" ? "vipPersonality" : "vipInterests")}</Label>
              <Textarea id={`cs-${k}`} value={draft[k]} onChange={set(k)} maxLength={LIMITS.text} rows={3} />
            </div>
          ))}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={redraw} onChange={(e) => setRedraw(e.target.checked)} className="size-4 accent-[var(--primary)]" />
            {t("vipRedraw")}
          </label>
          <div className="flex gap-2">
            <button type="button" onClick={onDone} className="flex-1 rounded-full border border-border px-5 py-2.5 text-sm hover:bg-accent">
              {t("vipCancel")}
            </button>
            <button type="submit" disabled={saving} className="flex-1 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-ember hover:opacity-90 disabled:opacity-60">
              {t("vipSave")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
