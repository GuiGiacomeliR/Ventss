/** Free vs Ilimitado plan rules, shared by UI, chat server and tests (DB triggers mirror these numbers). */
export const UNLIMITED_PRICE_ID = "unlimited_monthly_brl";
export const UNLIMITED_PRICE_CENTS = 2000;
export const FREE_CONVERSATIONS_PER_MONTH = 5;
export const FREE_MESSAGES_PER_CONVERSATION = 20;
export const FREE_MODEL = "openai/gpt-oss-20b";
export const UNLIMITED_MODEL = "openai/gpt-oss-120b";

export const modelFor = (unlimited: boolean) => (unlimited ? UNLIMITED_MODEL : FREE_MODEL);

export function conversationsLeft(createdAts: string[], now = new Date()): number {
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const used = createdAts.filter((d) => new Date(d).getTime() >= start).length;
  return Math.max(0, FREE_CONVERSATIONS_PER_MONTH - used);
}

export const canSendMore = (userMessagesSoFar: number, unlimited: boolean) =>
  unlimited || userMessagesSoFar < FREE_MESSAGES_PER_CONVERSATION;

export type SubRow = { status: string; current_period_end: string | null; price_id: string };
export function isUnlimited(sub: SubRow | null | undefined, now = Date.now()): boolean {
  if (!sub || sub.price_id !== UNLIMITED_PRICE_ID) return false;
  const end = sub.current_period_end ? new Date(sub.current_period_end).getTime() : null;
  if (["active", "trialing", "past_due"].includes(sub.status)) return end === null || end > now;
  return sub.status === "canceled" && end !== null && end > now;
}
