/** Transient visual interactions only; decorations never change care stats or XP. */
export const PET_DECOR_REACTIONS = {
  "🍄": "jump",
  "⭐": "hug",
  "🌲": "prick",
  "🎈": "fly",
  "🌻": "sniff",
  "🪴": "regrow",
} as const;

export type PetDecorReaction = typeof PET_DECOR_REACTIONS[keyof typeof PET_DECOR_REACTIONS];
export const PET_DECOR_DURATION_MS = 6000;

export function reactionForDecor(decor: string): PetDecorReaction | null {
  return PET_DECOR_REACTIONS[decor as keyof typeof PET_DECOR_REACTIONS] ?? null;
}