import { Check, Moon, Palette, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  APP_THEMES,
  applyCustomColors,
  applyMode,
  applyTheme,
  CUSTOM_LABEL,
  CUSTOM_PARTS,
  THEME_LABEL,
  type AppMode,
  type AppTheme,
  type CustomColors,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Light/dark switch plus the color choices; previews instantly on the whole page. */
export function AppearancePicker({
  theme,
  mode,
  custom,
  onTheme,
  onMode,
  onCustom,
}: {
  theme: AppTheme;
  mode: AppMode;
  custom: CustomColors;
  onTheme: (t: AppTheme) => void;
  onMode: (m: AppMode) => void;
  onCustom: (c: CustomColors) => void;
}) {
  const { t } = useI18n();
  const modes: { id: AppMode; label: string; Icon: typeof Sun }[] = [
    { id: "dark", label: t("modeDark"), Icon: Moon },
    { id: "light", label: t("modeLight"), Icon: Sun },
  ];

  return (
    <div className="space-y-4">
      {theme !== "custom" && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t("mode")}</legend>
          <div className="grid grid-cols-2 gap-2 pt-1">
            {modes.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={mode === id}
                onClick={() => {
                  onMode(id);
                  applyMode(id);
                }}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition-colors",
                  mode === id ? "border-primary bg-primary/15 text-foreground ring-2 ring-ring" : "border-border bg-card/50 text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("appColor")}</legend>
        <p className="text-xs text-muted-foreground">{t("appColorDesc")}</p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          {APP_THEMES.map((id) => (
            <button
              key={id}
              type="button"
              data-theme={id}
              onClick={() => {
                onTheme(id);
                applyTheme(id);
              }}
              aria-pressed={theme === id}
              className={cn(
                "flex items-center gap-2 rounded-full border bg-background py-1.5 pr-3.5 pl-1.5 text-xs font-medium text-foreground transition-shadow",
                theme === id ? "border-primary ring-2 ring-ring" : "border-border",
              )}
            >
              <span className="grid size-6 place-items-center rounded-full bg-ember text-primary-foreground">
                {theme === id ? <Check className="size-3.5" /> : id === "custom" && <Palette className="size-3.5" />}
              </span>
              {t(THEME_LABEL[id])}
            </button>
          ))}
        </div>
      </fieldset>

      {theme === "custom" && (
        <fieldset className="grid grid-cols-2 gap-2 rounded-2xl border border-border bg-card/50 p-3">
          <legend className="sr-only">{t("colorCustom")}</legend>
          {CUSTOM_PARTS.map((part) => (
            <label key={part} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm hover:bg-muted">
              <input
                type="color"
                value={custom[part]}
                onChange={(e) => {
                  const next = { ...custom, [part]: e.target.value };
                  onCustom(next);
                  applyCustomColors(next);
                }}
                className="size-8 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent"
              />
              {t(CUSTOM_LABEL[part])}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
