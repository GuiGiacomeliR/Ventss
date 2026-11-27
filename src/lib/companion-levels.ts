/** Shared browser/server rules; only the optional shortcut is paid. */
export const XP_PER_LEVEL = 100;
export const XP_PER_ACTION = 10;
export const EXTRAS_PRICE_CENTS = 0;
export const SKIP_PRICE_CENTS = 500;
export const SKIP_PRICE_ID = "vip_skip_level5_brl";

export const extrasLevelFor = (kind: string) => kind === "friend" ? 5 : 25;
export const skipXpFor = (kind: string) => (extrasLevelFor(kind) - 1) * XP_PER_LEVEL;

export function levelFor(xp: number): { level: number; into: number; pct: number } {
  const x = Math.max(0, Math.floor(xp || 0));
  const into = x % XP_PER_LEVEL;
  return { level: Math.floor(x / XP_PER_LEVEL) + 1, into, pct: Math.round(into / XP_PER_LEVEL * 100) };
}

export function canUseExtras(c: { kind: string; xp: number; status: string }): boolean {
  return (c.status === "paid" || c.status === "prototype") && levelFor(c.xp).level >= extrasLevelFor(c.kind);
}

export const xpAfterSkip = (kind: string, xp: number) => Math.max(xp, skipXpFor(kind));
/** XP each pet care action gives (user's rule). */
export const PET_CARE_XP = { play: 10, cuddle: 5, feed: 5, rest: 5 } as const;
export const petCareXp = (action: string) => PET_CARE_XP[action as keyof typeof PET_CARE_XP] ?? 5;
