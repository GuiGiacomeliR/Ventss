import { petCareXp } from "@/lib/companion-levels";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, X, Bed, Drumstick, Hand, Heart, Settings2 } from "lucide-react";
import { CompanionSettings } from "./CompanionSettings";
import { CompanionExtras, LevelBar } from "./CompanionExtras";
import { MessageView } from "@/components/chat/MessageView";
import { Composer } from "@/components/chat/Composer";
import { supabase } from "@/integrations/supabase/client";
import { streamChat } from "@/lib/chat-client";
import { useI18n, type TKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  XP_PER_ACTION,
  applyCare,
  companionMessagesQuery,
  companionsQuery,
  currentStats,
  petMood,
  petNeed,
  type CareAction,
  type Companion,
  type CompanionMessage,
} from "@/lib/vip";
import { CompanionSprite } from "./CompanionSprite";

const uid = () => crypto.randomUUID();

export function CompanionDetail({ companion, userId, onBack }: { companion: Companion; userId: string; onBack: () => void }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<"main" | "extras" | "settings">("main");
  const subtitle = [
    companion.kind === "animal" ? companion.species || t("vipAnimal") : t("vipFriend"),
    companion.age != null ? `${companion.age} ${companion.age === 1 ? t("vipYear") : t("vipYears")}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const header = (
    <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
      <button type="button" onClick={onBack} aria-label={t("vipBack")} className="rounded-full p-2 text-muted-foreground hover:bg-accent hover:text-foreground">
        <ArrowLeft className="size-5" />
      </button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-2xl font-medium">{companion.name}</h1>
        <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <div className="flex w-full shrink-0 justify-between rounded-full border border-border p-0.5 text-sm sm:w-auto sm:justify-start" role="tablist">
        {(
          [
            ["main", companion.kind === "friend" ? t("vipTalk") : t("vipCare")],
            ["extras", t("vipExtrasTab")],
            ["settings", t("vipSettings")],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn("inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 sm:flex-none", tab === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {k === "settings" && <Settings2 className="size-3.5" />}
            {label}
          </button>
        ))}
      </div>
    </div>
  );

  if (tab === "extras") return <CompanionExtras companion={companion} userId={userId} header={header} />;
  if (tab === "settings") return <CompanionSettings companion={companion} userId={userId} header={header} onDone={() => setTab("main")} />;

  return companion.kind === "friend" ? (
    <FriendChat companion={companion} userId={userId} header={header} />
  ) : (
    <PetCare companion={companion} userId={userId} header={header} />
  );
}

function FriendChat({ companion, userId, header }: { companion: Companion; userId: string; header: React.ReactNode }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const key = companionMessagesQuery(companion.id).queryKey;
  const messages = useQuery(companionMessagesQuery(companion.id));
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const msgs = messages.data ?? [];

  useEffect(() => {
    if (!zoom) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setZoom(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [zoom]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [msgs]);

  const patch = (fn: (list: CompanionMessage[]) => CompanionMessage[]) => qc.setQueryData<CompanionMessage[]>(key, (old) => fn(old ?? []));

  const send = async (text: string) => {
    if (busy) return;
    const user: CompanionMessage = { id: uid(), role: "user", content: text };
    const reply: CompanionMessage = { id: uid(), role: "assistant", content: "" };
    const history = [...msgs, user].filter((m) => !m.error).slice(-40);
    patch((l) => [...l, user, reply]);
    setBusy(true);
    addXp(qc, userId, companion);
    void supabase.from("companion_messages").insert({ id: user.id, companion_id: companion.id, user_id: userId, role: "user", content: text });
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let content = "";
    let failed = false;
    try {
      await streamChat(
        history.map((m) => ({ role: m.role, content: m.content })),
        (e) => {
          if (e.type === "delta") {
            content += e.text;
            patch((l) => l.map((m) => (m.id === reply.id ? { ...m, content } : m)));
          } else if (e.type === "error") {
            failed = true;
            patch((l) => l.map((m) => (m.id === reply.id ? { ...m, content: e.message, error: true } : m)));
          }
        },
        { signal: ctrl.signal, failMessage: t("sendFail"), endpoint: "/api/companion-chat", extra: { companionId: companion.id } },
      );
    } catch {
      if (!ctrl.signal.aborted) {
        failed = true;
        patch((l) => l.map((m) => (m.id === reply.id ? { ...m, content: t("connectFail"), error: true } : m)));
      }
    }
    setBusy(false);
    abortRef.current = null;
    if (!failed && content.trim()) {
      void supabase.from("companion_messages").insert({ id: reply.id, companion_id: companion.id, user_id: userId, role: "assistant", content });
    } else if (!failed) {
      patch((l) => l.filter((m) => m.id !== reply.id));
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pt-6">
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">{header}</div>
          <button type="button" onClick={() => setZoom(true)} aria-label={companion.name} className="shrink-0 rounded-2xl transition-transform hover:scale-105">
            <CompanionSprite companion={companion} userId={userId} autoDraw animate className="size-20 sm:size-24" />
          </button>
        </div>
        {zoom && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={companion.name}
            onClick={() => setZoom(false)}
            className="fixed inset-0 z-50 grid animate-zoom-fill place-items-center bg-background/95 p-4 backdrop-blur"
          >
            <CompanionSprite companion={companion} userId={userId} animate className="h-[min(92vh,92vw)] w-[min(92vh,92vw)]" />
            <span className="absolute bottom-6 left-1/2 -translate-x-1/2 font-display text-2xl">{companion.name}</span>
            <button
              type="button"
              autoFocus
              onClick={() => setZoom(false)}
              aria-label={t("vipClose")}
              className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-ember"
            >
              <X className="size-5" /> {t("vipClose")}
            </button>
          </div>
        )}
        <div className="mt-3"><LevelBar companion={companion} userId={userId} /></div>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-6">
          {msgs.length === 0 && !messages.isLoading && (
            <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{t("vipChatEmpty")}</p>
          )}
          {msgs.map((m, i) => (
            <MessageView
              key={m.id}
              message={m}
              streaming={busy && i === msgs.length - 1}
              avatar={<CompanionSprite companion={companion} userId={userId} className="mt-1 size-8 shrink-0 rounded-full" />}
            />
          ))}
        </div>
      </div>
      <div className="shrink-0 px-4 pb-4">
        <div className="mx-auto w-full max-w-3xl">
          <Composer onSend={send} onStop={() => abortRef.current?.abort()} busy={busy} autoFocus placeholder={t("vipChatPlaceholder")} />
        </div>
      </div>
    </div>
  );
}

const ACTIONS: { action: CareAction; label: TKey; react: TKey; Icon: typeof Heart }[] = [
  { action: "feed", label: "vipFeed", react: "vipFeedReact", Icon: Drumstick },
  { action: "play", label: "vipPlay", react: "vipPlayReact", Icon: Hand },
  { action: "rest", label: "vipRest", react: "vipRestReact", Icon: Bed },
  { action: "cuddle", label: "vipCuddle", react: "vipCuddleReact", Icon: Heart },
];

const NEED_TEXT: Record<CareAction, TKey> = { feed: "vipNeedFeed", play: "vipNeedPlay", rest: "vipNeedRest", cuddle: "vipNeedAttention" };
const MOOD_TEXT = { happy: "vipMoodHappy", ok: "vipMoodOk", sad: "vipMoodSad" } as const;

function PetCare({ companion, userId, header }: { companion: Companion; userId: string; header: React.ReactNode }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [now, setNow] = useState(() => Date.now());
  const [reaction, setReaction] = useState<{ text: TKey; n: number } | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const stats = currentStats(companion, now);
  const mood = petMood(stats);
  const need = petNeed(stats);

  const care = async (action: CareAction, react: TKey) => {
    const next = applyCare(currentStats(companion), action);
    const cared_at = new Date().toISOString();
    qc.setQueryData<Companion[]>(companionsQuery(userId).queryKey, (old) =>
      (old ?? []).map((c) => (c.id === companion.id ? { ...c, ...next, cared_at, xp: c.xp + petCareXp(action) } : c)),
    );
    setNow(Date.now());
    setReaction((r) => ({ text: react, n: (r?.n ?? 0) + 1 }));
    await supabase.from("companions").update({ ...next, cared_at, xp: companion.xp + petCareXp(action) }).eq("id", companion.id);
  };

  const bars: [TKey, number][] = [
    ["vipFullness", stats.fullness],
    ["vipFun", stats.fun],
    ["vipEnergy", stats.energy],
    ["vipAttention", stats.attention],
  ];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-xl px-4 py-6">
        {header}
        <div className="mx-auto mt-6 flex w-fit flex-col items-center">
          <div key={reaction?.n ?? 0} className={cn(reaction && (reaction.text === "vipPlayReact" ? "animate-play" : "animate-hop"))}>
            <CompanionSprite companion={companion} userId={userId} autoDraw animate className="size-56 sm:size-64" />
          </div>
          {reaction && (
            <span key={`r${reaction.n}`} className="mt-3 animate-rise whitespace-nowrap rounded-full bg-bubble px-4 py-1.5 text-sm text-bubble-foreground shadow-ember">
              {t(reaction.text)}
            </span>
          )}
        </div>

        <p className="mt-5 text-center font-display text-lg">
          {t(MOOD_TEXT[mood])}
          {need && <span className="block text-sm text-muted-foreground">{t(NEED_TEXT[need])}</span>}
        </p>

        <div className="mt-5"><LevelBar companion={companion} userId={userId} /></div>
        <div className="mt-3 space-y-3 rounded-2xl border border-border bg-card/50 p-4">
          {bars.map(([label, value]) => (
            <div key={label}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{t(label)}</span>
                <span className="text-muted-foreground">{value}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={t(label)} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
                <div className={cn("h-full rounded-full transition-[width] duration-500", value < 30 ? "bg-destructive" : "bg-primary")} style={{ width: `${value}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ACTIONS.map(({ action, label, react, Icon }) => (
            <button
              key={action}
              type="button"
              onClick={() => care(action, react)}
              className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card/50 px-3 py-3 text-sm transition-colors hover:border-primary/50 hover:bg-card"
            >
              <Icon className="size-5 text-primary" />
              {t(label)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** +XP for one chat message, kept in the cached list and saved. */
function addXp(qc: ReturnType<typeof useQueryClient>, userId: string, companion: Companion) {
  const key = companionsQuery(userId).queryKey;
  const cur = qc.getQueryData<Companion[]>(key)?.find((c) => c.id === companion.id)?.xp ?? companion.xp;
  const xp = cur + XP_PER_ACTION;
  qc.setQueryData<Companion[]>(key, (old) => (old ?? []).map((c) => (c.id === companion.id ? { ...c, xp } : c)));
  void supabase.from("companions").update({ xp }).eq("id", companion.id);
}
