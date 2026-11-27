import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppearancePicker } from "@/components/profile/AppearancePicker";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery, type Profile } from "@/lib/chat-data";
import { useI18n } from "@/lib/i18n";
import {
  APP_FONTS,
  applySettings,
  DEFAULT_SETTINGS,
  FONT_LABEL,
  FONT_STACK,
  storedSettings,
  TEXT_SCALE,
  TEXT_SIZE_LABEL,
  TEXT_SIZES,
  toSettings,
  type AppSettings,
} from "@/lib/settings";
import {
  applyCustomColors,
  applyMode,
  applyTheme,
  isAppMode,
  isAppTheme,
  storedAppearance,
  storedCustomColors,
  toCustomColors,
  type AppMode,
  type AppTheme,
  type CustomColors,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Configurações — Ventss" },
      { name: "description", content: "Mude cores, tamanho da letra e fonte do Ventss." },
      { property: "og:title", content: "Configurações — Ventss" },
      { property: "og:description", content: "Mude cores, tamanho da letra e fonte do Ventss." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user } = Route.useRouteContext();
  const { t } = useI18n();
  const { data, isLoading } = useQuery(profileQuery(user.id));

  return (
    <div className="min-h-dvh bg-hearth px-4 py-10">
      <div className="mx-auto max-w-lg">
        <Link to="/chat" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> {t("back")}
        </Link>
        <div className="rounded-3xl border border-border bg-background/80 p-6 sm:p-8">
          <h1 className="mb-1 font-display text-2xl font-medium">{t("setTitle")}</h1>
          <p className="mb-6 text-sm text-muted-foreground">{t("setDesc")}</p>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">{t("loading")}</p>
          ) : (
            <SettingsForm userId={user.id} profile={data} />
          )}
        </div>
      </div>
    </div>
  );
}

const choice = (active: boolean) =>
  cn(
    "rounded-xl border px-3 py-2.5 text-sm transition-colors",
    active ? "border-primary bg-primary/15 text-foreground ring-2 ring-ring" : "border-border bg-card/50 text-muted-foreground hover:text-foreground",
  );

function SettingsForm({ userId, profile }: { userId: string; profile: Profile | null | undefined }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [theme, setTheme] = useState<AppTheme>(() => (isAppTheme(profile?.theme) ? profile.theme : storedAppearance().theme));
  const [mode, setMode] = useState<AppMode>(() => (isAppMode(profile?.mode) ? profile.mode : storedAppearance().mode));
  const [custom, setCustom] = useState<CustomColors>(() =>
    profile?.custom_colors ? toCustomColors(profile.custom_colors) : storedCustomColors(),
  );
  const [settings, setSettings] = useState<AppSettings>(() => (profile?.settings ? toSettings(profile.settings) : storedSettings()));
  const [saving, setSaving] = useState(false);

  // Show the page in the saved look while editing it.
  useEffect(() => {
    applyCustomColors(custom);
    applyTheme(theme);
    applyMode(mode);
    applySettings(settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Every change previews right away on the whole page.
  const update = (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    applySettings(next);
  };

  const save = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ theme, mode, custom_colors: custom, settings, updated_at: new Date().toISOString() })
        .eq("id", userId);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["profile", userId] });
      toast.success(t("setSaved"));
      navigate({ to: "/chat" });
    } catch (err) {
      console.error(err);
      toast.error(t("saveFail"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-7">
      <section className="space-y-3">
        <h2 className="font-display text-lg font-medium">{t("setLook")}</h2>
        <AppearancePicker theme={theme} mode={mode} custom={custom} onTheme={setTheme} onMode={setMode} onCustom={setCustom} />
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-medium">{t("setText")}</h2>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t("setTextSize")}</legend>
          <div className="grid grid-cols-4 gap-2 pt-1">
            {TEXT_SIZES.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={settings.textSize === id}
                onClick={() => update({ textSize: id })}
                className={cn(choice(settings.textSize === id), "flex flex-col items-center gap-1 px-1")}
              >
                <span aria-hidden style={{ fontSize: `${TEXT_SCALE[id] / 100}rem` }} className="font-semibold leading-none">A</span>
                <span className="text-xs">{t(TEXT_SIZE_LABEL[id])}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t("setFont")}</legend>
          <div className="grid grid-cols-2 gap-2 pt-1">
            {APP_FONTS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={settings.font === id}
                onClick={() => update({ font: id })}
                className={choice(settings.font === id)}
                style={{ fontFamily: FONT_STACK[id] }}
              >
                {t(FONT_LABEL[id])}
              </button>
            ))}
          </div>
        </fieldset>

        <p className="rounded-2xl bg-bubble px-4 py-3 text-[0.975rem] leading-7">{t("setPreview")}</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-medium">{t("setOther")}</h2>
        <Toggle
          label={t("setReduceMotion")}
          desc={t("setReduceMotionDesc")}
          checked={settings.reduceMotion}
          onChange={(v) => update({ reduceMotion: v })}
        />
        <Toggle
          label={t("setEnterToSend")}
          desc={t("setEnterToSendDesc")}
          checked={settings.enterToSend}
          onChange={(v) => update({ enterToSend: v })}
        />
      </section>

      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="flex-1 rounded-xl bg-ember py-3 text-sm font-semibold text-primary-foreground shadow-ember transition-opacity disabled:opacity-60"
        >
          {saving ? t("saving") : t("save")}
        </button>
        <button
          type="button"
          onClick={() => update(DEFAULT_SETTINGS)}
          className="rounded-xl border border-border px-4 py-3 text-sm text-muted-foreground hover:text-foreground"
        >
          {t("setReset")}
        </button>
      </div>
    </div>
  );
}

function Toggle({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-border bg-card/50 px-4 py-3">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted-foreground">{desc}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-primary" : "bg-muted")}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 size-5 rounded-full bg-background shadow transition-transform",
            checked && "translate-x-5",
          )}
        />
      </button>
    </label>
  );
}
