import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppearancePicker } from "@/components/profile/AppearancePicker";
import { supabase } from "@/integrations/supabase/client";
import { avatarQuery, type Profile } from "@/lib/chat-data";
import { useI18n } from "@/lib/i18n";
import {
  applyMode,
  applyCustomColors,
  applyTheme,
  storedCustomColors,
  toCustomColors,
  type CustomColors,
  GENDER_LABEL,
  GENDERS,
  isAppMode,
  isAppTheme,
  joinGender,
  splitGender,
  storedAppearance,
  type AppMode,
  type AppTheme,
} from "@/lib/theme";
import { guessCountry, LANGUAGE_CODES, languageName, matchLanguage, sortedCountries } from "@/lib/locales";

const field =
  "w-full rounded-xl border border-border bg-card/50 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";

export function ProfileForm({
  userId,
  profile,
  submitLabel,
  onDone,
  showAppearance = true,
}: {
  userId: string;
  profile: Profile | null | undefined;
  submitLabel: string;
  onDone: () => void;
  /** The profile page hides colors: they live on the Configurações page. */
  showAppearance?: boolean;
}) {
  const { t, lang, setLang } = useI18n();
  const qc = useQueryClient();
  const [name, setName] = useState(profile?.display_name ?? "");
  const [language, setLanguage] = useState(
    profile?.onboarded ? profile.language : matchLanguage(lang),
  );
  const [country, setCountry] = useState(profile?.country ?? guessCountry(navigator.language));
  const [birth, setBirth] = useState(profile?.birth_date ?? "");
  const [about, setAbout] = useState(profile?.about ?? "");
  const [gender, setGender] = useState(() => splitGender(profile?.gender).choice);
  const [genderOther, setGenderOther] = useState(() => splitGender(profile?.gender).custom);
  // New accounts start with whatever was picked on the sign-up screen.
  const [theme, setTheme] = useState<AppTheme>(() =>
    profile?.onboarded && isAppTheme(profile.theme) ? profile.theme : storedAppearance().theme,
  );
  const [mode, setMode] = useState<AppMode>(() =>
    profile?.onboarded && isAppMode(profile.mode) ? profile.mode : storedAppearance().mode,
  );
  const [custom, setCustom] = useState<CustomColors>(() =>
    profile?.onboarded && profile.custom_colors ? toCustomColors(profile.custom_colors) : storedCustomColors(),
  );
  // Show the page in the saved look while editing it.
  useEffect(() => {
    applyCustomColors(custom);
    applyTheme(theme);
    applyMode(mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const { data: currentAvatar } = useQuery(avatarQuery(profile?.avatar_url));
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : currentAvatar), [file, currentAvatar]);
  const countries = useMemo(() => sortedCountries(lang), [lang]);
  const languages = useMemo(
    () => LANGUAGE_CODES.map((c) => ({ code: c, name: languageName(c) })),
    [],
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !language || !country) {
      toast.error(t("required"));
      return;
    }
    setSaving(true);
    try {
      let avatar = profile?.avatar_url ?? null;
      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${userId}/avatar-${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
        if (error) throw error;
        avatar = path;
      }
      const { error } = await supabase.from("profiles").upsert({
        id: userId,
        display_name: name.trim().slice(0, 80),
        avatar_url: avatar,
        language,
        country,
        birth_date: birth || null,
        about: about.trim().slice(0, 500) || null,
        gender: joinGender(gender, genderOther),
        theme,
        mode,
        custom_colors: custom,
        onboarded: true,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      setLang(language);
      await qc.invalidateQueries({ queryKey: ["profile", userId] });
      toast.success(t("saved"));
      onDone();
    } catch (err) {
      console.error(err);
      toast.error(t("saveFail"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex items-center gap-4">
        <label className="group relative grid size-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full border border-border bg-card">
          {preview ? (
            <img src={preview} alt="" className="size-full object-cover" />
          ) : (
            <Camera className="size-7 text-muted-foreground" />
          )}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 5 * 1024 * 1024) {
      toast.error(t("photoTooBig"));
      return;
    }
              setFile(f);
            }}
          />
        </label>
        <div>
          <p className="text-sm font-medium">{t("photo")}</p>
          <p className="text-xs text-muted-foreground">{t("choosePhoto")} · {t("optional")}</p>
        </div>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{t("name")}</span>
        <input className={field} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder={t("namePlaceholder")} />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">{t("language")}</span>
          <select className={field} value={language} onChange={(e) => setLanguage(e.target.value)}>
            {languages.map((l) => (
              <option key={l.code} value={l.code}>{l.name}</option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">{t("country")}</span>
          <select className={field} value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">{t("chooseCountry")}</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>{c.name}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">{t("gender")}</span>
          <select className={field} value={gender} onChange={(e) => setGender(e.target.value)}>
            <option value="">{t("choose")}</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>{t(GENDER_LABEL[g])}</option>
            ))}
          </select>
        </label>
        {gender === "other" && (
          <input
            className={field}
            value={genderOther}
            maxLength={40}
            aria-label={t("genderOtherPlaceholder")}
            placeholder={t("genderOtherPlaceholder")}
            onChange={(e) => setGenderOther(e.target.value)}
          />
        )}
      </div>

      {showAppearance && (
        <AppearancePicker theme={theme} mode={mode} custom={custom} onTheme={setTheme} onMode={setMode} onCustom={setCustom} />
      )}

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{t("birthDate")} <span className="text-muted-foreground">({t("optional")})</span></span>
        <input type="date" className={field} value={birth} onChange={(e) => setBirth(e.target.value)} />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{t("about")} <span className="text-muted-foreground">({t("optional")})</span></span>
        <textarea className={field} rows={3} maxLength={500} value={about} onChange={(e) => setAbout(e.target.value)} placeholder={t("aboutPlaceholder")} />
      </label>

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-xl bg-ember py-3 text-sm font-semibold text-primary-foreground shadow-ember transition-opacity disabled:opacity-60"
      >
        {saving ? t("saving") : submitLabel}
      </button>
    </form>
  );
}
