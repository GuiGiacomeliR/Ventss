import type { TKey } from "@/lib/i18n";

// Extra preferences on the Configurações page (colors live in theme.ts).
export const TEXT_SIZES = ["sm", "md", "lg", "xl"] as const;
export type TextSize = (typeof TEXT_SIZES)[number];
/** Root font size (%) per text size; every rem-based size in the app scales with it. */
export const TEXT_SCALE: Record<TextSize, number> = { sm: 87.5, md: 100, lg: 112.5, xl: 125 };
export const TEXT_SIZE_LABEL: Record<TextSize, TKey> = {
  sm: "setSizeSm",
  md: "setSizeMd",
  lg: "setSizeLg",
  xl: "setSizeXl",
};

export const APP_FONTS = ["default", "arial", "times", "verdana"] as const;
export type AppFont = (typeof APP_FONTS)[number];
export const FONT_LABEL: Record<AppFont, TKey> = {
  default: "setFontDefault",
  arial: "setFontArial",
  times: "setFontTimes",
  verdana: "setFontVerdana",
};
/** CSS font stack used for the preview buttons (the page itself uses [data-font] in styles.css). */
export const FONT_STACK: Record<AppFont, string> = {
  default: "Figtree, ui-sans-serif, system-ui, sans-serif",
  arial: "Arial, Helvetica, sans-serif",
  times: '"Times New Roman", Times, serif',
  verdana: "Verdana, Geneva, sans-serif",
};

export type AppSettings = {
  textSize: TextSize;
  font: AppFont;
  reduceMotion: boolean;
  enterToSend: boolean;
};
export const DEFAULT_SETTINGS: AppSettings = { textSize: "md", font: "default", reduceMotion: false, enterToSend: true };

const KEY = "vents.settings";

/** Cleans saved/unknown data into valid settings, falling back to the defaults. */
export function toSettings(v: unknown): AppSettings {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const pick = <T extends string>(list: readonly T[], val: unknown, def: T): T =>
    typeof val === "string" && (list as readonly string[]).includes(val) ? (val as T) : def;
  return {
    textSize: pick(TEXT_SIZES, o["textSize"], DEFAULT_SETTINGS.textSize),
    font: pick(APP_FONTS, o["font"], DEFAULT_SETTINGS.font),
    reduceMotion: typeof o["reduceMotion"] === "boolean" ? o["reduceMotion"] : DEFAULT_SETTINGS.reduceMotion,
    enterToSend: typeof o["enterToSend"] === "boolean" ? o["enterToSend"] : DEFAULT_SETTINGS.enterToSend,
  };
}

export function storedSettings(): AppSettings {
  try {
    return toSettings(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Applies the settings to the whole page; call from effects or event handlers only. */
export function applySettings(v: unknown) {
  const s = toSettings(v);
  const html = document.documentElement;
  html.style.fontSize = `${TEXT_SCALE[s.textSize]}%`;
  html.dataset["font"] = s.font;
  if (s.reduceMotion) html.dataset["motion"] = "reduce";
  else delete html.dataset["motion"];
  localStorage.setItem(KEY, JSON.stringify(s));
}
