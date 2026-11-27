import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { MpPayButton } from "@/components/MpPay";
import { Lock, Maximize2, Rocket, Trophy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { PET_DECOR_DURATION_MS, reactionForDecor } from "@/lib/pet-decor";
import {
  DECOR, DRINKS, FOODS, HOUSE_COLORS, ROOFS, SKIP_PRICE_CENTS, skipXpFor, extrasLevelFor,
  canUseExtras, companionsQuery, dataUrlToBlob, formatPrice, levelFor,
  type ChaseExtras, type Companion, type PetExtras,
} from "@/lib/vip";
import { CompanionSprite } from "./CompanionSprite";

type Purchase = "skip";

/** Level + XP bar, with an optional paid shortcut. */
export function LevelBar({ companion, userId }: { companion: Companion; userId: string }) {
  const { t, lang } = useI18n();
  const [buy, setBuy] = useState(false);
  const { level, into, pct } = levelFor(companion.xp);
  return (
    <div className="rounded-2xl border border-border bg-card/50 p-3">
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="inline-flex items-center gap-1.5 font-medium"><Trophy className="size-4 text-primary" /> {t("vipLevel")} {level}</span>
        <span className="text-muted-foreground">{into}/100 XP</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${pct}%` }} /></div>
      {companion.xp < skipXpFor(companion.kind) && (
        <Button variant="outline" size="sm" className="mt-2 gap-1.5" onClick={() => setBuy(true)}>
          <Rocket className="size-4" /> {t("vipSkip")} {extrasLevelFor(companion.kind)} — {formatPrice(SKIP_PRICE_CENTS, lang)}
        </Button>
      )}
      <LevelCheckout companion={companion} userId={userId} purchase={buy ? "skip" : null} onClose={() => setBuy(false)} />
    </div>
  );
}

function LevelCheckout({ companion, userId, purchase, onClose }: { companion: Companion; userId: string; purchase: Purchase | null; onClose: () => void }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const close = () => { onClose(); qc.invalidateQueries({ queryKey: companionsQuery(userId).queryKey }); };
  return (
    <Dialog open={!!purchase} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("vipSkip")} {extrasLevelFor(companion.kind)}</DialogTitle>
          <DialogDescription>{companion.name} — {formatPrice(SKIP_PRICE_CENTS, lang)}</DialogDescription>
        </DialogHeader>
        {purchase && <MpPayButton purchase="skip" companionId={companion.id} back="/chat?view=vip" />}
      </DialogContent>
    </Dialog>
  );
}

/** Free extras at the companion's required level, without an unlock purchase. */
export function CompanionExtras({ companion, userId, header }: { companion: Companion; userId: string; header: React.ReactNode }) {
  const { t } = useI18n();
  const unlocked = canUseExtras(companion);
  const qc = useQueryClient();

  const save = async (extras: Record<string, string>) => {
    const merged = { ...((companion.extras as Record<string, string>) ?? {}), ...extras };
    qc.setQueryData<Companion[]>(companionsQuery(userId).queryKey, (old) => (old ?? []).map((c) => (c.id === companion.id ? { ...c, extras: merged } : c)));
    const { error } = await supabase.from("companions").update({ extras: merged }).eq("id", companion.id);
    if (error) toast.error(t("saveFail"));
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-xl space-y-4 px-4 py-6">
        {header}
        <LevelBar companion={companion} userId={userId} />
        {!unlocked ? (
          <div className="rounded-2xl border border-dashed border-border p-6 text-center">
            <Lock className="mx-auto mb-2 size-6 text-primary" />
            <p className="font-display text-lg">{companion.kind === "animal" ? t("vipExtrasPet") : t("vipExtrasFriend")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("vipExtrasHow")}</p>
            <p className="mt-4 text-sm">{t("vipExtrasNeed")} {extrasLevelFor(companion.kind)}</p>
          </div>
        ) : companion.kind === "animal" ? (
          <PetHome companion={companion} userId={userId} extras={(companion.extras ?? {}) as PetExtras} save={save} />
        ) : (
          <ChaseGame companion={companion} userId={userId} extras={(companion.extras ?? {}) as ChaseExtras} save={save} />
        )}
      </div>
    </div>
  );
}

function Picker({ label, items, value, onPick, render }: { label: string; items: readonly string[]; value?: string | undefined; onPick: (v: string) => void; render?: (v: string) => React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((it) => (
          <button key={it} type="button" onClick={() => onPick(it)} aria-pressed={value === it}
            className={cn("rounded-xl border px-3 py-1.5 text-sm", value === it ? "border-primary bg-primary/15" : "border-border hover:border-primary/50")}>
            {render ? render(it) : it}
          </button>
        ))}
      </div>
    </div>
  );
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, v + amt));
  return `rgb(${c(n >> 16)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
}

function House({ model, color, door }: { model: string; color: string; door: React.ReactNode }) {
  const dark = shade(color, -70), frame = shade(color, -60);
  const win = (cls: string) => <div className={cn("home-window absolute size-9 rounded-md border-4", cls)} style={{ borderColor: frame }} />;
  const doorway = (cls = "h-20 w-20 rounded-t-full") => (
    <div className={cn("absolute bottom-0 left-1/2 -translate-x-1/2 overflow-hidden", cls)} style={{ background: dark }}>{door}</div>
  );
  if (model === "⛺") // tent: the whole thing is a triangle with a flap door
    return (
      <div className="relative mx-auto h-48 w-56 -ml-4 drop-shadow-md">
        <div className="absolute inset-0" style={{ background: `linear-gradient(110deg, ${color} 50%, ${shade(color, -30)} 50%)`, clipPath: "polygon(50% 0, 100% 100%, 0 100%)" }} />
        <div className="absolute bottom-0 left-1/2 h-24 w-24 -translate-x-1/2 overflow-hidden" style={{ background: dark, clipPath: "polygon(50% 0, 100% 100%, 0 100%)" }}>{door}</div>
        <div className="absolute -top-3 left-1/2 h-4 w-1 -translate-x-1/2 bg-foreground/60" />
      </div>
    );
  if (model === "🛖") // hut: round walls under a straw dome
    return (
      <div className="relative mx-auto w-52 -ml-2">
        <div className="relative z-[1] mx-auto h-24 w-60 -ml-4 rounded-t-full drop-shadow-md" style={{ background: "repeating-linear-gradient(100deg,#c79a4b 0 8px,#a87a32 8px 12px)" }} />
        <div className="relative -mt-3 h-28 rounded-b-[40%] shadow-lg" style={{ background: `linear-gradient(${color}, ${shade(color, -35)})` }}>
          {win("left-5 top-6 rounded-full")}
          {doorway("h-20 w-16 rounded-t-full")}
        </div>
      </div>
    );
  if (model === "🏡") // cottage: wide house, flat-top roof, chimney, three windows
    return (
      <div className="relative -ml-6 w-60">
        <div className="home-chimney absolute -top-6 right-10 h-10 w-5 rounded-t" style={{ background: frame }}>
          <span className="home-smoke absolute -top-3 left-0.5 size-4 rounded-full" />
          <span className="home-smoke absolute -top-3 left-0.5 size-4 rounded-full" style={{ animationDelay: "1.2s" }} />
        </div>
        <div className="mx-auto h-16 w-64 -ml-2 drop-shadow-md" style={{ background: "linear-gradient(#2f6f4f,#1f4a35)", clipPath: "polygon(20% 0, 80% 0, 100% 100%, 0 100%)" }} />
        <div className="relative h-28 rounded-b-xl shadow-lg" style={{ background: `linear-gradient(${color}, ${shade(color, -35)})` }}>
          {win("left-3 top-4")}{win("right-3 top-4")}
          {doorway("h-20 w-16 rounded-t-lg")}
        </div>
      </div>
    );
  // classic house: pointed red roof + chimney
  return (
    <div className="relative">
      <div className="home-chimney absolute top-5 right-8 h-16 w-5 rounded-t" style={{ background: frame }}>
        <span className="home-smoke absolute -top-3 left-0.5 size-4 rounded-full" />
        <span className="home-smoke absolute -top-3 left-0.5 size-4 rounded-full" style={{ animationDelay: "1.2s" }} />
      </div>
      <div className="mx-auto h-24 w-56 -ml-4 drop-shadow-md" style={{ background: "linear-gradient(#b03a2e,#7a241b)", clipPath: "polygon(50% 0, 100% 100%, 0 100%)" }} />
      <div className="relative h-32 rounded-b-xl shadow-lg" style={{ background: `linear-gradient(${color}, ${shade(color, -35)})` }}>
        {win("left-3 top-4")}{win("right-3 top-4")}
        {doorway()}
      </div>
    </div>
  );
}

function PetHome({ companion, userId, extras, save }: { companion: Companion; userId: string; extras: PetExtras; save: (e: Record<string, string>) => void }) {
  const { t } = useI18n();
  const color = extras.houseColor ?? HOUSE_COLORS[0] ?? "";
  const [food, foodName] = (extras.food ?? FOODS[0] ?? "").split(" ");
  const [drink, drinkName] = (extras.drink ?? DRINKS[0] ?? "").split(" ");
  const model = extras.roof ?? ROOFS[0] ?? "🏠";
  const decor = extras.decor ?? DECOR[0] ?? "🌻";
  const [meal, setMeal] = useState<"food" | "drink" | null>(null);
  const [interaction, setInteraction] = useState<{ decor: string; slot: number; id: number } | null>(null);
  const decorTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mealTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const feed = (m: "food" | "drink") => {
    clearTimeout(decorTimer.current); setInteraction(null);
    clearTimeout(mealTimer.current); setMeal(m); mealTimer.current = setTimeout(() => setMeal(null), 3000);
  };
  const playDecor = (slot: number) => {
    if (!reactionForDecor(decor)) return;
    clearTimeout(mealTimer.current); setMeal(null);
    clearTimeout(decorTimer.current);
    setInteraction({ decor, slot, id: Date.now() });
    decorTimer.current = setTimeout(() => setInteraction(null), PET_DECOR_DURATION_MS);
  };
  useEffect(() => {
    setInteraction(null); clearTimeout(decorTimer.current);
  }, [decor]);
  useEffect(() => () => { clearTimeout(mealTimer.current); clearTimeout(decorTimer.current); }, []);
  const scene = useRef<HTMLDivElement>(null);
  return (
    <div className="space-y-4">
      <div ref={scene} className="home-scene relative h-80 w-full overflow-hidden rounded-3xl border border-border fullscreen:h-full fullscreen:rounded-none">
        <button type="button" aria-label={t("vipChaseFull")}
          onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void scene.current?.requestFullscreen?.(); }}
          className="absolute right-2 top-2 z-10 grid size-9 place-items-center rounded-full bg-background/80 hover:bg-background">
          <Maximize2 className="size-4" />
        </button>
        {/* sky: sun + drifting clouds */}
        <div className="home-sun absolute right-8 top-6 size-14 rounded-full" />
        <div className="home-cloud absolute top-8 h-6 w-20 rounded-full" style={{ animationDuration: "28s" }} />
        <div className="home-cloud absolute top-20 h-5 w-14 rounded-full" style={{ animationDuration: "40s", animationDelay: "-15s" }} />
        {/* hills + grass */}
        <div className="home-hill absolute -bottom-16 -left-10 h-40 w-2/3 rounded-[50%]" />
        <div className="home-hill absolute -bottom-20 -right-10 h-44 w-2/3 rounded-[50%] opacity-80" />
        <div className="home-grass absolute inset-x-0 bottom-0 h-16" />

        {/* house: each model has its own shape */}
        <div className="absolute bottom-10 left-1/2 w-48 -translate-x-1/2">
          <House model={model} color={color} door={
            <div className={cn("absolute inset-x-0 bottom-0 flex justify-center", meal || interaction ? "opacity-0" : "home-pet")}>
              <CompanionSprite companion={companion} userId={userId} animate className="size-20" />
            </div>
          } />
        </div>

        {/* The clicked decoration and pet share one animation timeline. */}
        {[0, 1].map((slot) => {
          const active = interaction?.slot === slot ? interaction : null;
          const reaction = active ? reactionForDecor(active.decor) : null;
          return (
            <div key={slot} className={cn("pet-decor-anchor", slot === 1 && "pet-decor-secondary")}>
              <div key={active?.id ?? "idle"} className="pet-decor-stage" data-reaction={reaction ?? undefined}>
                <Button type="button" variant="ghost" aria-label={`${t("vipHouseDecor")} ${decor} ${slot + 1}`}
                  title={`${t("vipHouseDecor")} ${decor}`} onClick={() => playDecor(slot)}
                  className="pet-decor-button">
                  <span className={cn("pet-decor-object", !active && "home-sway")} aria-hidden="true">{decor}</span>
                  {reaction === "regrow" && <><span className="pet-decor-seedling" aria-hidden="true">🌱</span><span className="pet-decor-leaf" aria-hidden="true">🍃</span></>}
                </Button>
                {reaction && <div className="pet-decor-actor pointer-events-none" data-pet-reaction={reaction}>
                  <CompanionSprite companion={companion} userId={userId} className="size-16" />
                  {reaction === "hug" && <span className="pet-decor-arms" aria-hidden="true">🫶</span>}
                  <span className="pet-decor-emotion" aria-hidden="true">{reaction === "prick" ? "💥" : reaction === "sniff" ? "💕" : reaction === "regrow" ? "😯" : reaction === "fly" ? "💨" : "✨"}</span>
                </div>}
              </div>
            </div>
          );
        })}

        {/* pet walks to the bowl and eats/drinks */}
        {meal && (
          <div className={cn("pet-eat absolute bottom-6 z-[5]", meal === "food" ? "right-[7.5rem]" : "right-[2.5rem]")}>
            <CompanionSprite companion={companion} userId={userId} className="size-16" />
            <span className="pet-eat-bubble absolute -top-5 left-1/2 -translate-x-1/2 text-lg">{meal === "food" ? "😋" : "💦"}</span>
          </div>
        )}

        {/* bowls */}
        <button type="button" onClick={() => feed("food")} aria-label={foodName ?? ""} className="absolute bottom-4 right-24 flex flex-col items-center">
          <span className={cn("text-2xl transition-transform duration-[2500ms]", meal === "food" && "scale-50 opacity-60")}>{food}</span>
          <span className="home-bowl -mt-2 block h-5 w-14 rounded-b-full" />
        </button>
        <button type="button" onClick={() => feed("drink")} aria-label={drinkName ?? ""} className="absolute bottom-4 right-6 flex flex-col items-center">
          <span className={cn("text-2xl transition-transform duration-[2500ms]", meal === "drink" && "scale-50 opacity-60")}>{drink}</span>
          <span className="home-bowl home-bowl-water -mt-2 block h-5 w-14 rounded-b-full" />
        </button>
      </div>
      <Picker label={t("vipHouseColor")} items={HOUSE_COLORS} value={color} onPick={(v) => save({ houseColor: v })}
        render={(v) => <span className="block size-5 rounded-full border border-border" style={{ background: v }} />} />
      <Picker label={t("vipHouseRoof")} items={ROOFS} value={extras.roof} onPick={(v) => save({ roof: v })} />
      <Picker label={t("vipHouseDecor")} items={DECOR} value={extras.decor} onPick={(v) => save({ decor: v })} />
      <Picker label={t("vipBowlFood")} items={FOODS} value={extras.food} onPick={(v) => save({ food: v })} />
      <Picker label={t("vipBowlDrink")} items={DRINKS} value={extras.drink} onPick={(v) => save({ drink: v })} />
    </div>
  );
}

const SIZE = 300, R = 18, ROUND_MS = 30000;
function useSignedUrl(path?: string) {
  const [url, setUrl] = useState<string>("");
  useEffect(() => {
    if (!path) { setUrl(""); return; }
    let live = true;
    supabase.storage.from("companions").createSignedUrl(path, 3600).then(({ data }) => { if (live) setUrl(data?.signedUrl ?? ""); });
    return () => { live = false; };
  }, [path]);
  return url;
}

type Who = "me" | "bot";

function ChaseGame({ companion, userId, extras, save }: { companion: Companion; userId: string; extras: ChaseExtras; save: (e: Record<string, string>) => void }) {
  const { t } = useI18n();
  const [state, setState] = useState<"idle" | "play" | "win" | "lose">("idle");
  const [it, setIt] = useState<Who>("bot");
  const [left, setLeft] = useState(ROUND_MS);
  const me = useRef({ x: 60, y: 150 }), bot = useRef({ x: 240, y: 150 }), keys = useRef(new Set<string>()), target = useRef<{ x: number; y: number } | null>(null);
  const [, tick] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const spriteUrl = useSignedUrl(extras.charPath);
  const [charText, setCharText] = useState(extras.charPrompt ?? "");
  const [makingChar, setMakingChar] = useState(false);
  const speed = Math.max(1, Math.min(5, Number(extras.speed ?? 3) || 3));
  const bgUrl = useSignedUrl(extras.bgPath);
  const [bgText, setBgText] = useState(extras.bgPrompt ?? "");
  const [making, setMaking] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (state === "play" && e.key.startsWith("Arrow")) e.preventDefault(); keys.current.add(e.key.toLowerCase()); };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [state]);

  useEffect(() => {
    if (state !== "play") return;
    const start = performance.now(); let last = start; let raf = 0;
    let tagger: Who = it; let safeUntil = start + 1200;
    const clamp = (v: number) => Math.max(R, Math.min(SIZE - R, v));
    const mySpeed = 1.6 + speed * 0.55; // 2.15 .. 4.35
    const loop = (now: number) => {
      const dt = Math.min(50, now - last) / 16; last = now;
      const k = keys.current; let dx = 0, dy = 0;
      if (k.has("arrowleft") || k.has("a")) dx -= 1; if (k.has("arrowright") || k.has("d")) dx += 1;
      if (k.has("arrowup") || k.has("w")) dy -= 1; if (k.has("arrowdown") || k.has("s")) dy += 1;
      if (!dx && !dy && target.current) { dx = target.current.x - me.current.x; dy = target.current.y - me.current.y; if (Math.hypot(dx, dy) < 4) dx = dy = 0; }
      const n = Math.hypot(dx, dy) || 1;
      if (dx || dy) me.current = { x: clamp(me.current.x + (dx / n) * mySpeed * dt), y: clamp(me.current.y + (dy / n) * mySpeed * dt) };
      // Friend: chases when it's the tagger, runs away (avoiding walls) otherwise.
      let bx = me.current.x - bot.current.x, by = me.current.y - bot.current.y;
      const bn = Math.hypot(bx, by) || 1;
      if (tagger === "bot") { bx /= bn; by /= bn; } else {
        bx = -bx / bn + (SIZE / 2 - bot.current.x) / SIZE * 1.4; by = -by / bn + (SIZE / 2 - bot.current.y) / SIZE * 1.4;
      }
      bx += (Math.random() - 0.5) * 0.5; by += (Math.random() - 0.5) * 0.5;
      const m = Math.hypot(bx, by) || 1;
      const botSpeed = now < safeUntil && tagger === "bot" ? 0.6 : tagger === "bot" ? 2.9 : 2.7;
      bot.current = { x: clamp(bot.current.x + (bx / m) * botSpeed * dt), y: clamp(bot.current.y + (by / m) * botSpeed * dt) };
      if (now >= safeUntil && Math.hypot(me.current.x - bot.current.x, me.current.y - bot.current.y) < R * 1.6) {
        tagger = tagger === "me" ? "bot" : "me"; setIt(tagger); safeUntil = now + 1200;
      }
      const remaining = ROUND_MS - (now - start); setLeft(Math.max(0, remaining)); tick((x) => x + 1);
      if (remaining <= 0) { setState(tagger === "me" ? "lose" : "win"); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, speed]);

  const start = () => {
    me.current = { x: 60, y: 150 }; bot.current = { x: 240, y: 150 }; target.current = null;
    setIt(Math.random() < 0.5 ? "me" : "bot"); setLeft(ROUND_MS); setState("play");
  };
  const point = (e: React.PointerEvent) => {
    const r = area.current?.getBoundingClientRect(); if (!r) return;
    target.current = { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
  };
  const makeBg = () => generate("background", bgText, setMaking);
  const makeChar = () => generate("character", charText, setMakingChar);
  const generate = async (kind: "background" | "character" | "friend", text: string, setBusy: (b: boolean) => void) => {
    const description = text.trim(); if (kind !== "friend" && description.length < 2) return;
    setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/chase-background", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ companionId: companion.id, description, kind }),
      });
      const json = (await res.json()) as { image?: string };
      if (!res.ok || !json.image) throw new Error(String(res.status));
      const path = `${userId}/chase-${kind}-${companion.id}-${Date.now()}.png`;
      const up = await supabase.storage.from("companions").upload(path, await dataUrlToBlob(json.image), { contentType: "image/png", upsert: true });
      if (up.error) throw up.error;
      save(kind === "background" ? { bgPath: path, bgPrompt: description } : kind === "friend" ? { friendPath: path } : { charPath: path, charPrompt: description });
    } catch {
      if (kind === "friend") return;
      toast.error(t(kind === "background" ? "vipChaseBgFail" : "vipChaseCharFail"));
    } finally { setBusy(false); }
  };
  const pos = (p: { x: number; y: number }) => ({ left: `${(p.x / SIZE) * 100}%`, top: `${(p.y / SIZE) * 100}%` });
  const background = bgUrl ? `center / cover no-repeat url("${bgUrl}")` : "linear-gradient(#9be7a5,#3f8f4f)";

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl">Pega-pega</h2>
      <p className="text-sm text-muted-foreground">{t("vipChaseRules")}</p>
      <div ref={area} onPointerDown={point} onPointerMove={(e) => e.buttons && point(e)} onPointerUp={() => (target.current = null)}
        className="relative mx-auto aspect-square w-full max-w-sm fullscreen:max-w-none fullscreen:rounded-none touch-none select-none overflow-hidden rounded-2xl border border-border" style={{ background }}>
        <div className="absolute -translate-x-1/2 -translate-y-1/2" style={pos(me.current)}>
          {spriteUrl ? <img src={spriteUrl} alt="" className="size-12 object-contain drop-shadow-md" style={{ imageRendering: "pixelated" }} />
            : <span className="grid size-12 place-items-center text-3xl">🏃</span>}
          {state === "play" && it === "me" && <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-sm">⭐</span>}
        </div>
        <div className="absolute -translate-x-1/2 -translate-y-1/2" style={pos(bot.current)}>
          {/* Always the companion's original portrait, so it looks exactly as created. */}
          <CompanionSprite companion={companion} userId={userId} className="size-12 rounded-xl border-0 bg-transparent drop-shadow-md" />
          {state === "play" && it === "bot" && <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-sm">⭐</span>}
        </div>
        <div className="absolute left-2 top-2 rounded-full bg-background/80 px-2 py-0.5 text-sm">
          {state === "play" ? (it === "me" ? t("vipChaseYouIt") : `${companion.name} ${t("vipChaseFriendIt")}`) : ""}
        </div>
        <div className="absolute right-2 top-2 rounded-full bg-background/80 px-2 py-0.5 text-sm">{Math.ceil(left / 1000)}s</div>
        <button type="button" aria-label={t("vipChaseFull")} onPointerDown={(e) => e.stopPropagation()}
          onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void area.current?.requestFullscreen?.(); }}
          className="absolute bottom-2 right-2 z-10 grid size-9 place-items-center rounded-full bg-background/80 hover:bg-background">
          <Maximize2 className="size-4" />
        </button>
        {state !== "play" && (
          <div className="absolute inset-0 grid place-items-center bg-background/60 p-4 text-center">
            <div>
              {state === "win" && <p className="mb-2 font-display text-xl">{t("vipChaseWin")}</p>}
              {state === "lose" && <p className="mb-2 font-display text-xl">{t("vipChaseLose")}</p>}
              <p className="mb-3 text-sm">{t("vipChaseHint")}</p>
              <Button onClick={start}>{state === "idle" ? t("vipChasePlay") : t("vipChaseAgain")}</Button>
            </div>
          </div>
        )}
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium">{t("vipChaseChar")}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input value={charText} onChange={(e) => setCharText(e.target.value)} maxLength={300} placeholder={t("vipChaseCharPh")}
            className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm" />
          <Button onClick={makeChar} disabled={makingChar || charText.trim().length < 2}>{makingChar ? t("vipChaseBgMaking") : t("vipChaseCharMake")}</Button>
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium">{t("vipChaseSpeed")}: {speed}</p>
        <input type="range" min={1} max={5} step={1} value={speed} disabled={state === "play"}
          onChange={(e) => save({ speed: e.target.value })} className="w-full max-w-sm accent-primary" />
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium">{t("vipChaseBg")}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input value={bgText} onChange={(e) => setBgText(e.target.value)} maxLength={300} placeholder={t("vipChaseBgPh")}
            className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm" />
          <Button onClick={makeBg} disabled={making || bgText.trim().length < 2}>{making ? t("vipChaseBgMaking") : t("vipChaseBgMake")}</Button>
        </div>
      </div>
    </div>
  );
}
