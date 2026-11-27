import type { TKey } from "@/lib/i18n";
import { applySettings, storedSettings } from "@/lib/settings";

// App colors a person can pick; "default" is the original brown + dark yellow look.
// "custom" uses the person's own colors (see CustomColors).
export const APP_THEMES = ["default", "floresta", "oceano", "lavanda", "rosa", "terracota", "noite", "xadrez", "custom"] as const;
export type AppTheme = (typeof APP_THEMES)[number];

export const THEME_LABEL: Record<AppTheme, TKey> = {
  default: "colorDefault",
  floresta: "colorForest",
  oceano: "colorOcean",
  lavanda: "colorLavender",
  rosa: "colorRose",
  terracota: "colorTerracotta",
  noite: "colorNight",
  xadrez: "colorChess",
  custom: "colorCustom",
};

// Light or dark surfaces; works with every color above. Dark is the default.
export const APP_MODES = ["dark", "light"] as const;
export type AppMode = (typeof APP_MODES)[number];

const STORAGE_KEY = "vents.theme";
const MODE_KEY = "vents.mode";
const CUSTOM_KEY = "vents.custom";

/** The parts of the app a person can color themselves (hex values). */
export type CustomColors = { background: string; bubble: string; logo: string; buttons: string };
export const CUSTOM_PARTS = ["background", "bubble", "logo", "buttons"] as const;
export const CUSTOM_LABEL: Record<(typeof CUSTOM_PARTS)[number], TKey> = {
  background: "customBackground",
  bubble: "customBubbles",
  logo: "customLogo",
  buttons: "customButtons",
};
export const DEFAULT_CUSTOM: CustomColors = { background: "#2e1f14", bubble: "#4a3424", logo: "#e0a800", buttons: "#e0a800" };

const HEX = /^#[0-9a-f]{6}$/i;
export function toCustomColors(v: unknown): CustomColors {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const pick = (k: keyof CustomColors) => (typeof o[k] === "string" && HEX.test(o[k] as string) ? (o[k] as string) : DEFAULT_CUSTOM[k]);
  return { background: pick("background"), bubble: pick("bubble"), logo: pick("logo"), buttons: pick("buttons") };
}

/** Black or white text, whichever reads better on the given color. */
export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lin = (c: number) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  const l = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return l > 0.22 ? "#1b1b1b" : "#ffffff";
}

/** Sets the person's own colors on the page (used when the color is "custom"). Effects/handlers only. */
export function applyCustomColors(colors: unknown) {
  const c = toCustomColors(colors);
  const st = document.documentElement.style;
  st.setProperty("--c-bg", c.background);
  st.setProperty("--c-fg", readableOn(c.background));
  st.setProperty("--c-bubble", c.bubble);
  st.setProperty("--c-bubble-fg", readableOn(c.bubble));
  st.setProperty("--c-logo", c.logo);
  st.setProperty("--c-logo-fg", readableOn(c.logo));
  st.setProperty("--c-btn", c.buttons);
  st.setProperty("--c-btn-fg", readableOn(c.buttons));
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(c));
}

export function storedCustomColors(): CustomColors {
  try {
    return toCustomColors(JSON.parse(localStorage.getItem(CUSTOM_KEY) ?? "null"));
  } catch {
    return DEFAULT_CUSTOM;
  }
}

export function isAppTheme(v: unknown): v is AppTheme {
  return typeof v === "string" && (APP_THEMES as readonly string[]).includes(v);
}

export function isAppMode(v: unknown): v is AppMode {
  return typeof v === "string" && (APP_MODES as readonly string[]).includes(v);
}

/** Applies the color to the whole page; call from effects or event handlers only. */
export function applyTheme(theme: string | null | undefined) {
  const t = isAppTheme(theme) ? theme : "default";
  document.documentElement.dataset["theme"] = t;
  localStorage.setItem(STORAGE_KEY, t);
}

/** Applies light/dark to the whole page; call from effects or event handlers only. */
export function applyMode(mode: string | null | undefined) {
  const m = isAppMode(mode) ? mode : "dark";
  const html = document.documentElement;
  html.dataset["mode"] = m;
  html.classList.toggle("dark", m === "dark");
  localStorage.setItem(MODE_KEY, m);
}

export function storedAppearance(): { theme: AppTheme; mode: AppMode } {
  const t = localStorage.getItem(STORAGE_KEY);
  const m = localStorage.getItem(MODE_KEY);
  return { theme: isAppTheme(t) ? t : "default", mode: isAppMode(m) ? m : "dark" };
}

export function restoreStoredTheme() {
  applySettings(storedSettings());
  const { theme, mode } = storedAppearance();
  applyCustomColors(storedCustomColors());
  applyTheme(theme);
  applyMode(mode);
}

export const GENDERS = ["female", "male", "nonbinary", "other", "prefer_not"] as const;
export const GENDER_LABEL: Record<(typeof GENDERS)[number], TKey> = {
  female: "genderFemale",
  male: "genderMale",
  nonbinary: "genderNonbinary",
  other: "genderOther",
  prefer_not: "genderPreferNot",
};

/** Splits a saved gender into the list choice plus the person's own words for "other". */
export function splitGender(saved: string | null | undefined): { choice: string; custom: string } {
  if (!saved) return { choice: "", custom: "" };
  if ((GENDERS as readonly string[]).includes(saved)) return { choice: saved, custom: "" };
  return { choice: "other", custom: saved };
}

/** Value to save: the person's own words when they picked "other" and typed something. */
export function joinGender(choice: string, custom: string): string | null {
  if (!choice) return null;
  if (choice === "other") return custom.trim().slice(0, 40) || "other";
  return choice;
}
