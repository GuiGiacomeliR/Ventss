import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { ArchiveRestore, ChevronLeft, ChevronRight, Crown, LogOut, RefreshCw, PanelLeftOpen, RotateCcw, Settings, SquarePen, Trash2, UserRound } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { filterThemes, layoutRows, shuffle, shuffleGallery, type GalleryImage } from "@/lib/gallery";
import { GalleryCustomize, galleryCustomQuery, galleryPhotosQuery } from "@/components/gallery/GalleryCustomize";

const SPAN_CLASS: Record<number, string> = { 3: "col-span-3", 4: "col-span-4", 5: "col-span-5", 6: "col-span-6", 12: "col-span-12" };
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { ChatSidebar } from "@/components/chat/ChatSidebar";
import { Composer } from "@/components/chat/Composer";
import { MessageView } from "@/components/chat/MessageView";
import { VipView } from "@/components/vip/VipView";
import { HelpView } from "@/components/HelpView";
import { HiddenCompanions } from "@/components/vip/HiddenCompanions";
import { PlanDialog, usePlan } from "@/components/plan/PlanDialog";
import { canSendMore } from "@/lib/plan";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import {
  avatarQuery,
  conversationsQuery,
  messagesQuery,
  profileQuery,
  titleFrom,
  uid,
  type ChatMessage,
} from "@/lib/chat-data";
import { streamChat } from "@/lib/chat-client";
import { useI18n } from "@/lib/i18n";
import { applyCustomColors, applyMode, applyTheme } from "@/lib/theme";
import { applySettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

type View = "hide" | "imgs" | "vip" | "help";
type Search = { c?: string; view?: View; paid?: string };

export const Route = createFileRoute("/_authenticated/chat")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(typeof s["c"] === "string" && s["c"] ? { c: s["c"] } : {}),
    ...(s["view"] === "hide" || s["view"] === "imgs" || s["view"] === "vip" || s["view"] === "help" ? { view: s["view"] as View } : {}),
    // Set by the checkout return URL: the companion that was just paid for.
    ...(typeof s["paid"] === "string" && /^[0-9a-f-]{36}$/i.test(s["paid"]) ? { paid: s["paid"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Conversa — Ventss" },
      { name: "description", content: "Converse com seu terapeuta virtual no Ventss." },
      { property: "og:title", content: "Conversa — Ventss" },
      { property: "og:description", content: "Converse com seu terapeuta virtual no Ventss." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ChatPage,
});

function ChatPage() {
  const { user } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/chat" });
  const qc = useQueryClient();
  const { t, lang, setLang } = useI18n();

  const profile = useQuery(profileQuery(user.id));
  const convs = useQuery(conversationsQuery(user.id));
  const activeId = search.view ? null : (search.c ?? null);
  const messages = useQuery({ ...messagesQuery(activeId ?? "none"), enabled: !!activeId });
  const avatar = useQuery(avatarQuery(profile.data?.avatar_url));

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const all = convs.data ?? [];
  const visible = all.filter((c) => !c.deleted_at && !c.archived_at);
  const archived = all.filter((c) => c.archived_at && !c.deleted_at);
  const hidden = all.filter((c) => c.deleted_at);
  const [zoom, setZoom] = useState<GalleryImage | null>(null);
  const [kit, setKit] = useState<GalleryImage[]>([]);
  const [rows, setRows] = useState<number[][]>([]);
  const galleryRef = useRef<HTMLDivElement>(null);
  const gender = profile.data?.gender ?? null;
  const custom = useQuery(galleryCustomQuery(user.id));
  const customPaid = custom.data?.status === "paid";
  const myPhotos = useQuery(galleryPhotosQuery(user.id, customPaid));
  const themeKey = customPaid ? (custom.data?.themes ?? []).join(",") : "";
  const photoKey = (myPhotos.data ?? []).map((p) => p.id).join(",");
  const reshuffle = () => {
    // Buyers of the custom Imgs see only their chosen themes, mixed with their own photos.
    const own: GalleryImage[] = customPaid
      ? (myPhotos.data ?? []).map((p) => ({ src: p.url, w: 1024, h: 1024, theme: "espacos", pt: "Sua foto", en: "Your photo" }))
      : [];
    const next = customPaid ? shuffle([...filterThemes(shuffleGallery(gender), custom.data?.themes), ...own]) : shuffleGallery(gender);
    setKit(next);
    setRows(layoutRows(next.length));
  };

  // Every image, in a new order every time the Imgs tab is opened.
  useEffect(() => {
    if (search.view === "imgs") reshuffle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.view, gender, themeKey, photoKey]);
  const msgs = activeId ? (messages.data ?? []) : [];
  const busy = busyId !== null;

  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) setSidebarOpen(false);
  }, []);

  useEffect(() => {
    if (!profile.data) return;
    if (profile.data.custom_colors) applyCustomColors(profile.data.custom_colors);
    applyTheme(profile.data.theme);
    applyMode(profile.data.mode);
    if (profile.data.settings) applySettings(profile.data.settings);
  }, [profile.data?.theme, profile.data?.mode, profile.data?.custom_colors, profile.data?.settings]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const l = profile.data?.language;
    if (l && l !== lang) setLang(l);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.data?.language]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [msgs]);

  const unlimited = usePlan(user.id);
  const [planOpen, setPlanOpen] = useState(false);
  const [planReason, setPlanReason] = useState<string | null>(null);

  if (profile.isSuccess && !profile.data?.onboarded) return <Navigate to="/onboarding" />;

  const closeOnMobile = () => {
    if (window.matchMedia("(max-width: 767px)").matches) setSidebarOpen(false);
  };
  const refreshConvs = () => qc.invalidateQueries({ queryKey: ["conversations", user.id] });
  const setMsgs = (id: string, fn: (m: ChatMessage[]) => ChatMessage[]) =>
    qc.setQueryData<ChatMessage[]>(["messages", id], (old) => fn(old ?? []));

  const askUpgrade = (reason: string | null) => { setPlanReason(reason); setPlanOpen(true); };

  const newChat = () => {
    navigate({ search: {} });
    closeOnMobile();
  };

  const stop = () => abortRef.current?.abort();

  const send = async (text: string) => {
    let convId = activeId;
    if (!convId) {
      const { data, error } = await supabase
        .from("conversations")
        .insert({ title: titleFrom(text), user_id: user.id })
        .select("id")
        .single();
      if (error?.message?.includes("free_conversation_limit")) {
        askUpgrade(t("vipPlanConvLimit"));
        return;
      }
      if (error || !data) {
      toast.error(t("saveFail"));
      return;
    }
      convId = data.id;
      qc.setQueryData<ChatMessage[]>(["messages", convId], []);
      navigate({ search: { c: convId } });
    }
    const id = convId;
    const prior = (qc.getQueryData<ChatMessage[]>(["messages", id]) ?? []).filter((m) => !m.error && m.content.trim());
    if (!canSendMore(prior.filter((m) => m.role === "user").length, unlimited)) {
      askUpgrade(t("vipPlanMsgLimit"));
      return;
    }
    const assistantId = uid();
    setMsgs(id, (m) => [...m, { id: uid(), role: "user", content: text }, { id: assistantId, role: "assistant", content: "" }]);
    setBusyId(id);

    const { error: userErr } = await supabase.from("messages").insert({ conversation_id: id, role: "user", content: text, user_id: user.id });
    if (userErr?.message?.includes("free_message_limit")) {
      setMsgs(id, (m) => m.slice(0, -2));
      setBusyId(null);
      askUpgrade(t("vipPlanMsgLimit"));
      return;
    }
    if (userErr) console.error("save user message", userErr);

    const patch = (fn: (m: ChatMessage) => Partial<ChatMessage>) =>
      setMsgs(id, (list) => list.map((m) => (m.id === assistantId ? { ...m, ...fn(m) } : m)));

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const history = [...prior.map((m) => ({ role: m.role, content: m.content })), { role: "user" as const, content: text }].slice(-40);
      await streamChat(
        history,
        (e) => {
          if (e.type === "delta") patch((m) => ({ content: m.content + e.text }));
          else if (e.type === "error")
            patch((m) => (m.content ? { content: m.content + `\n\n_${e.message}_` } : { content: e.message, error: true }));
        },
        { signal: controller.signal, failMessage: t("sendFail") },
      );
    } catch (err) {
      if ((err as Error).name !== "AbortError") patch(() => ({ content: t("connectFail"), error: true }));
    } finally {
      const final = qc.getQueryData<ChatMessage[]>(["messages", id])?.find((m) => m.id === assistantId);
      if (final && !final.content) patch(() => ({ content: `_${t("interrupted")}_`, error: true }));
      if (final?.content && !final.error) {
        const { error } = await supabase.from("messages").insert({ conversation_id: id, role: "assistant", content: final.content, user_id: user.id });
        if (error) console.error("save assistant message", error);
      }
      await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", id);
      refreshConvs();
      setBusyId(null);
      abortRef.current = null;
    }
  };

  const moveToHide = async (id: string) => {
    if (busyId === id) stop();
    const { error } = await supabase.from("conversations").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    if (error) {
      toast.error(t("saveFail"));
      return;
    }
    if (activeId === id) navigate({ search: {} });
    refreshConvs();
  };
  const restore = async (id: string) => {
    const { error } = await supabase.from("conversations").update({ deleted_at: null, archived_at: null }).eq("id", id);
    if (error) {
      toast.error(t("saveFail"));
      return;
    }
    refreshConvs();
  };
  const setArchived = async (id: string, value: boolean) => {
    if (value && busyId === id) stop();
    const { error } = await supabase
      .from("conversations")
      .update({ archived_at: value ? new Date().toISOString() : null })
      .eq("id", id);
    if (error) {
      toast.error(t("saveFail"));
      return;
    }
    if (value && activeId === id) navigate({ search: {} });
    refreshConvs();
  };
  const deleteForever = async (ids: string[]) => {
    if (!ids.length || !window.confirm(t("confirmDeleteForever"))) return;
    const { error } = await supabase.from("conversations").delete().in("id", ids);
    if (error) {
      toast.error(t("saveFail"));
      return;
    }
    ids.forEach((id) => qc.removeQueries({ queryKey: ["messages", id] }));
    refreshConvs();
  };

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const tab = (active: boolean) =>
    cn(
      "shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors sm:px-4",
      active ? "bg-ember text-primary-foreground shadow-ember" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
    );

  const name = profile.data?.display_name ?? "";

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-background/70 backdrop-blur-sm md:hidden" onClick={() => setSidebarOpen(false)} />}
      <ChatSidebar
        open={sidebarOpen}
        conversations={visible}
        activeId={activeId}
        onSelect={(id) => {
          navigate({ search: { c: id } });
          closeOnMobile();
        }}
        onNew={newChat}
        onDelete={moveToHide}
        onArchive={(id) => setArchived(id, true)}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="relative flex min-w-0 flex-1 flex-col bg-hearth">
        <header className="flex shrink-0 flex-wrap items-center gap-x-1 gap-y-2 px-3 py-2 sm:h-14 sm:flex-nowrap sm:py-0">
          <div className="flex min-w-0 flex-1 items-center gap-1">
            {!sidebarOpen && (
              <>
                <button onClick={() => setSidebarOpen(true)} aria-label={t("openSidebar")} className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground">
                  <PanelLeftOpen className="size-5" />
                </button>
                <button onClick={newChat} aria-label={t("newChat")} className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground">
                  <SquarePen className="size-5" />
                </button>
                <Logo className="ml-1 hidden size-7 rounded-md sm:inline-grid" />
              </>
            )}
          </div>

          <nav className="order-last flex w-full items-center justify-between gap-1 overflow-x-auto rounded-full border border-border bg-card/50 p-1 sm:order-none sm:w-auto sm:justify-start" aria-label="Home / Hide / Imgs / VIP">
            <Link to="/chat" search={search.c ? { c: search.c } : {}} className={tab(!search.view)}>
              {t("home")}
            </Link>
            <Link to="/chat" search={{ view: "hide" }} className={tab(search.view === "hide")}>
              {t("hide")}
            </Link>
            <Link to="/chat" search={{ view: "help" }} className={tab(search.view === "help")}>
              Help
            </Link>
            <Link to="/chat" search={{ view: "imgs" }} className={tab(search.view === "imgs")}>
              {t("imgs")}
            </Link>
            <Link to="/chat" search={{ view: "vip" }} className={cn(tab(search.view === "vip"), "inline-flex items-center")}>
              <Crown className="mr-1 size-3.5" />
              {t("vip")}
            </Link>
          </nav>

          <div className="flex flex-1 items-center justify-end gap-2">
            <button
              onClick={() => askUpgrade(null)}
              className="hidden items-center gap-1 rounded-full border border-primary/50 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10 sm:inline-flex"
            >
              <Crown className="size-3.5" /> {unlimited ? "✨" : t("vipPlanButton")}
            </button>
            <PlanDialog open={planOpen} onOpenChange={setPlanOpen} reason={planReason} unlimited={unlimited} />
            <DropdownMenu>
              <DropdownMenuTrigger aria-label={t("profile")} className="grid size-9 place-items-center overflow-hidden rounded-full border border-border bg-card">
                {avatar.data ? <img src={avatar.data} alt="" className="size-full object-cover" /> : <UserRound className="size-4 text-muted-foreground" />}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">{name || user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile"><UserRound className="size-4" /> {t("profile")}</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/settings"><Settings className="size-4" /> {t("settings")}</Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => askUpgrade(null)}>
                  <Crown className="size-4" /> {t("vipPlanTitle")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={signOut}>
                  <LogOut className="size-4" /> {t("signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {search.view === "vip" ? (
          <VipView userId={user.id} {...(search.paid ? { paidId: search.paid } : {})} />
        ) : search.view === "help" ? (
          <HelpView />
        ) : search.view === "imgs" ? (
          <div ref={galleryRef} className="flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-6xl px-4 py-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-medium">{t("galleryTitle")}</h1>
                <GalleryCustomize userId={user.id} />
              </div>
              <p className="mt-1 mb-6 text-sm text-muted-foreground">{t("galleryDesc")}</p>
              <div className="space-y-2 sm:space-y-3">
                {rows.map((spans, r) => {
                  const start = rows.slice(0, r).reduce((n, row) => n + row.length, 0);
                  return (
                    <div key={r} className="grid h-[7.5rem] grid-cols-12 gap-2 sm:h-[11rem] sm:gap-3 lg:h-[14rem]">
                      {spans.map((span, j) => {
                        const img = kit[start + j];
                        if (!img) return null;
                        const alt = lang.toLowerCase().startsWith("pt") ? img.pt : img.en;
                        return (
                          <button
                            key={img.src}
                            onClick={() => setZoom(img)}
                            className={cn("group overflow-hidden rounded-2xl border border-border bg-card", SPAN_CLASS[span] ?? "col-span-4")}
                          >
                            <img
                              src={img.src}
                              alt={alt}
                              width={img.w}
                              height={img.h}
                              loading={r < 2 ? "eager" : "lazy"}
                              className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
              {kit.length > 0 && (
                <div className="flex flex-col items-center gap-5 py-16 text-center">
                  <p className="max-w-md font-display text-xl leading-snug">
                    {t(gender === "female" ? "galleryEndFemale" : "galleryEnd")}
                  </p>
                  <Logo label="Ventss" className="size-16 rounded-2xl shadow-ember" />
                  <button
                    type="button"
                    onClick={() => {
                      reshuffle();
                      galleryRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    aria-label={t("galleryShuffle")}
                    title={t("galleryShuffle")}
                    className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-ember transition-transform hover:rotate-180 duration-500"
                  >
                    <RefreshCw className="size-5" />
                  </button>
                </div>
              )}
            </div>
            <Dialog open={!!zoom} onOpenChange={(o) => !o && setZoom(null)}>
              <DialogContent
                className="h-[100dvh] max-h-[100dvh] w-screen max-w-none rounded-none border-0 bg-background p-0 sm:rounded-none"
                onKeyDown={(e) => {
                  if (!zoom || kit.length < 2) return;
                  const i = kit.findIndex((k) => k.src === zoom.src);
                  if (e.key === "ArrowRight") setZoom(kit[(i + 1) % kit.length] ?? null);
                  if (e.key === "ArrowLeft") setZoom(kit[(i - 1 + kit.length) % kit.length] ?? null);
                }}
              >
                <DialogTitle className="sr-only">{zoom ? (lang.toLowerCase().startsWith("pt") ? zoom.pt : zoom.en) : ""}</DialogTitle>
                {zoom && (
                  <div className="relative flex size-full items-center justify-center">
                    <img src={zoom.src} alt={lang.toLowerCase().startsWith("pt") ? zoom.pt : zoom.en} className="max-h-full max-w-full object-contain" />
                    {kit.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Anterior"
                          onClick={() => {
                            const i = kit.findIndex((k) => k.src === zoom.src);
                            setZoom(kit[(i - 1 + kit.length) % kit.length] ?? null);
                          }}
                          className="fixed left-3 top-1/2 z-50 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-card/80 text-foreground shadow-ember backdrop-blur hover:bg-primary hover:text-primary-foreground"
                        >
                          <ChevronLeft className="size-6" />
                        </button>
                        <button
                          type="button"
                          aria-label="Próxima"
                          onClick={() => {
                            const i = kit.findIndex((k) => k.src === zoom.src);
                            setZoom(kit[(i + 1) % kit.length] ?? null);
                          }}
                          className="fixed right-3 top-1/2 z-50 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-card/80 text-foreground shadow-ember backdrop-blur hover:bg-primary hover:text-primary-foreground"
                        >
                          <ChevronRight className="size-6" />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </div>
        ) : search.view === "hide" ? (
          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-3xl px-4 py-8">
              <section className="mb-10">
                <h1 className="font-display text-2xl font-medium">{t("archivedTitle")}</h1>
                <p className="mt-1 mb-5 text-sm text-muted-foreground">{t("archivedDesc")}</p>
                {archived.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{t("archivedEmpty")}</p>
                ) : (
                  <ul className="space-y-2">
                    {archived.map((c) => (
                      <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card/40 px-4 py-3">
                        <button onClick={() => navigate({ search: { c: c.id } })} className="min-w-0 flex-1 truncate text-left text-sm hover:text-primary">
                          {c.title}
                        </button>
                        <button onClick={() => setArchived(c.id, false)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-primary hover:bg-accent">
                          <ArchiveRestore className="size-3.5" /> {t("unarchive")}
                        </button>
                        <button onClick={() => moveToHide(c.id)} aria-label={t("moveToHide")} title={t("moveToHide")} className="rounded-full p-2 text-muted-foreground hover:bg-accent hover:text-destructive">
                          <Trash2 className="size-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-medium">{t("hiddenTitle")}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{t("hiddenDesc")}</p>
                </div>
                {hidden.length > 0 && (
                  <button onClick={() => deleteForever(hidden.map((c) => c.id))} className="rounded-full border border-border px-4 py-2 text-sm text-destructive hover:bg-card">
                    {t("emptyAll")}
                  </button>
                )}
              </div>
              {hidden.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">{t("hiddenEmpty")}</p>
              ) : (
                <ul className="space-y-2">
                  {hidden.map((c) => (
                    <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card/40 px-4 py-3">
                      <span className="min-w-0 flex-1 truncate text-sm">{c.title}</span>
                      <button onClick={() => restore(c.id)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-primary hover:bg-accent">
                        <RotateCcw className="size-3.5" /> {t("restore")}
                      </button>
                      <button onClick={() => deleteForever([c.id])} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-destructive hover:bg-accent">
                        <Trash2 className="size-3.5" /> {t("deleteForever")}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <HiddenCompanions userId={user.id} />
            </div>
          </div>
        ) : msgs.length === 0 && !messages.isLoading ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 pb-16">
            <Logo label="Ventss" className="mb-6 size-18 rounded-2xl shadow-ember" />
            <h1 className="mb-8 max-w-3xl text-center font-display text-3xl font-medium tracking-tight sm:text-4xl">
              {t("opening")} <span className="text-ember">{t("openingAccent")}</span>
            </h1>
            <div className="w-full max-w-3xl">
              <Composer onSend={send} onStop={stop} busy={busy} autoFocus />
              <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
                {(["s1", "s2", "s3"] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => send(t(k))}
                    className="rounded-2xl border border-border bg-card/40 px-4 py-3 text-left text-sm text-foreground transition-colors hover:border-primary/40 hover:bg-card"
                  >
                    {t(k)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto">
              <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-6">
                {msgs.map((m, i) => (
                  <MessageView key={m.id} message={m} streaming={busyId === activeId && i === msgs.length - 1} />
                ))}
              </div>
            </div>
            <div className="shrink-0 px-4 pb-4">
              <div className="mx-auto w-full max-w-3xl">
                <Composer onSend={send} onStop={stop} busy={busy} autoFocus />
                <p className="mt-2 text-center text-xs text-muted-foreground">{t("disclaimer")}</p>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
