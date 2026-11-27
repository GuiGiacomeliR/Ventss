import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Companion = Tables<"companions">;
export type CompanionKind = "animal" | "friend";
export type CompanionGender = "female" | "male" | "other";

/** One-time prices: pet R$ 20, friend R$ 25, or both together (bundle) for R$ 40. */
export const PRICE_CENTS = { animal: 2000, friend: 2500, bundle: 4000 } as const;
export const COMPANION_CURRENCY = "BRL";
/** Price ids registered with the payment provider. */
export const PRICE_IDS = { animal: "vip_pet_brl", friend: "vip_friend_brl", bundle: "vip_bundle_brl" } as const;
/** Each companion of a bundle stores half of the bundle price. */
export const BUNDLE_ITEM_CENTS = PRICE_CENTS.bundle / 2;

/** Custom Imgs tab (choose themes + add own photos), one-time. */
export const GALLERY_PRICE_CENTS = 5000;
export const GALLERY_PRICE_ID = "vip_gallery_brl";

export function priceFor(kind: CompanionKind, inBundle = false): number {
  return inBundle ? BUNDLE_ITEM_CENTS : PRICE_CENTS[kind];
}

/** New companions wait for payment; only the payment webhook marks them paid. Old free prototypes stay usable. */
export function isUnlocked(c: { status: string }): boolean {
  return c.status === "paid" || c.status === "prototype";
}

export const LIMITS = { name: 60, species: 80, text: 600, age: 150 } as const;

// Approximate value of R$ 1 in each language's usual currency (display only; checkout charges BRL).
const LOCAL_CURRENCY: Record<string, { currency: string; perBrl: number }> = {
  en: { currency: "USD", perBrl: 0.18 },
  es: { currency: "EUR", perBrl: 0.16 },
  zh: { currency: "CNY", perBrl: 1.3 },
  ja: { currency: "JPY", perBrl: 28 },
  ar: { currency: "SAR", perBrl: 0.68 },
  hi: { currency: "INR", perBrl: 15 },
  ur: { currency: "PKR", perBrl: 50 },
  fr: { currency: "EUR", perBrl: 0.16 },
  de: { currency: "EUR", perBrl: 0.16 },
  it: { currency: "EUR", perBrl: 0.16 },
  ru: { currency: "RUB", perBrl: 15 },
  bn: { currency: "BDT", perBrl: 21 },
};

function fmt(amount: number, lang: string, currency: string) {
  try {
    return new Intl.NumberFormat(lang, { style: "currency", currency }).format(amount);
  } catch {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(amount);
  }
}

/** Price in BRL; for other languages shows the approximate local amount first. */
export function formatPrice(cents: number, lang = "pt-BR", currency = COMPANION_CURRENCY): string {
  const brl = fmt(cents / 100, lang, currency);
  const local = LOCAL_CURRENCY[(lang.split("-")[0] ?? "").toLowerCase()];
  if (currency !== "BRL" || !local) return brl;
  return `≈ ${fmt((cents / 100) * local.perBrl, lang, local.currency)} (${brl})`;
}

export type CompanionDraft = {
  kind: CompanionKind;
  name: string;
  species: string;
  age: string;
  gender: CompanionGender | "";
  appearance: string;
  personality: string;
  interests: string;
};

/** Trims and caps the customer's characteristics; returns null when the name is missing. */
export function cleanDraft(d: CompanionDraft, bundleId: string | null = null) {
  const name = d.name.trim().slice(0, LIMITS.name);
  if (!name) return null;
  const ageNum = d.age.trim() === "" ? NaN : Math.round(Number(d.age));
  return {
    kind: d.kind,
    name,
    species: d.kind === "animal" ? d.species.trim().slice(0, LIMITS.species) || null : null,
    age: Number.isFinite(ageNum) && ageNum >= 0 && ageNum <= LIMITS.age ? ageNum : null,
    gender: d.gender || null,
    appearance: d.appearance.trim().slice(0, LIMITS.text),
    personality: d.personality.trim().slice(0, LIMITS.text),
    interests: d.interests.trim().slice(0, LIMITS.text),
    price_cents: priceFor(d.kind, !!bundleId),
    bundle_id: bundleId,
    currency: COMPANION_CURRENCY,
    status: "pending" as const,
  };
}

/** The editable characteristics after creation (settings tab); null when the name is missing. */
export function cleanEdit(d: CompanionDraft) {
  const row = cleanDraft(d);
  if (!row) return null;
  const { name, species, age, gender, appearance, personality, interests } = row;
  return { name, species, age, gender, appearance, personality, interests };
}

// ---------- Pet care ----------

export type PetStats = { fullness: number; fun: number; energy: number; attention: number };
export type CareAction = "feed" | "play" | "rest" | "cuddle";

/** Points lost per hour while nobody takes care of the pet. */
export const DECAY_PER_HOUR: PetStats = { fullness: 6, fun: 5, energy: 4, attention: 5 };

export const CARE_EFFECTS: Record<CareAction, Partial<PetStats>> = {
  feed: { fullness: 35, energy: 5 },
  play: { fun: 30, energy: -15, fullness: -5, attention: 20 },
  rest: { energy: 40 },
  cuddle: { fun: 15, attention: 30 },
};

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** The pet's stats right now, after the time passed since it was last cared for. */
export function currentStats(c: Pick<Companion, "fullness" | "fun" | "energy" | "attention" | "cared_at">, now = Date.now()): PetStats {
  const hours = Math.max(0, (now - new Date(c.cared_at).getTime()) / 3_600_000);
  return {
    fullness: clamp(c.fullness - DECAY_PER_HOUR.fullness * hours),
    fun: clamp(c.fun - DECAY_PER_HOUR.fun * hours),
    energy: clamp(c.energy - DECAY_PER_HOUR.energy * hours),
    attention: clamp(c.attention - DECAY_PER_HOUR.attention * hours),
  };
}

export function applyCare(stats: PetStats, action: CareAction): PetStats {
  const fx = CARE_EFFECTS[action];
  return {
    fullness: clamp(stats.fullness + (fx.fullness ?? 0)),
    fun: clamp(stats.fun + (fx.fun ?? 0)),
    energy: clamp(stats.energy + (fx.energy ?? 0)),
    attention: clamp(stats.attention + (fx.attention ?? 0)),
  };
}

export type PetMood = "happy" | "ok" | "sad";
export function petMood(s: PetStats): PetMood {
  const min = Math.min(s.fullness, s.fun, s.energy, s.attention);
  const avg = (s.fullness + s.fun + s.energy + s.attention) / 4;
  if (min < 20 || avg < 40) return "sad";
  if (avg >= 70) return "happy";
  return "ok";
}

/** What the pet needs most right now, or null when it's fine. */
export function petNeed(s: PetStats): CareAction | null {
  const lows: [CareAction, number][] = [
    ["feed", s.fullness],
    ["play", s.fun],
    ["rest", s.energy],
    ["cuddle", s.attention],
  ];
  const [action, value] = lows.sort((a, b) => a[1] - b[1])[0]!;
  return value < 40 ? action : null;
}

// ---------- Queries ----------

export const companionsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["companions", userId],
    queryFn: async (): Promise<Companion[]> => {
      const { data, error } = await supabase.from("companions").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const companionImageQuery = (path: string | null | undefined) =>
  queryOptions({
    queryKey: ["companion-image", path ?? ""],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async (): Promise<string | null> => {
      if (!path) return null;
      const { data, error } = await supabase.storage.from("companions").createSignedUrl(path, 3600);
      if (error) return null;
      return data.signedUrl;
    },
  });

export type CompanionMessage = { id: string; role: "user" | "assistant"; content: string; error?: boolean };

export const companionMessagesQuery = (companionId: string) =>
  queryOptions({
    queryKey: ["companion-messages", companionId],
    staleTime: Infinity,
    queryFn: async (): Promise<CompanionMessage[]> => {
      const { data, error } = await supabase
        .from("companion_messages")
        .select("id, role, content")
        .eq("companion_id", companionId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as CompanionMessage[];
    },
  });

/** Turns the generated data URL into a PNG file for storage. */
export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export { XP_PER_LEVEL, XP_PER_ACTION, EXTRAS_PRICE_CENTS, SKIP_PRICE_CENTS, SKIP_PRICE_ID,
  extrasLevelFor, skipXpFor, levelFor, canUseExtras, xpAfterSkip } from "./companion-levels";

export type PetExtras = { houseColor?: string; roof?: string; decor?: string; food?: string; drink?: string };
export type ChaseExtras = { avatar?: string; color?: string; background?: string; charPath?: string; friendPath?: string; charPrompt?: string; speed?: string; bgPath?: string; bgPrompt?: string };
export const HOUSE_COLORS = ["#8b5a2b", "#c0392b", "#2e86c1", "#27ae60", "#f1c40f", "#ecf0f1"];
export const ROOFS = ["🏠", "🛖", "🏡", "⛺"];
export const DECOR = ["🌻", "🌲", "🪴", "🎈", "⭐", "🍄"];
export const FOODS = ["🍖 Carne", "🐟 Peixe", "🥕 Cenoura", "🍎 Maçã", "🦴 Osso", "🌾 Ração"];
export const DRINKS = ["💧 Água", "🥛 Leite", "🧃 Suco", "🍵 Chá"];
export const AVATARS = ["🏃", "🦊", "🐱", "🤖", "🧙", "🦸"];
export const BACKGROUNDS = ["parque", "praia", "neve", "noite", "floresta"] as const;
