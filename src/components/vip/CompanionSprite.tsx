import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PawPrint, RefreshCw, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { streamImage } from "@/lib/stream-image";
import { cn } from "@/lib/utils";
import { companionImageQuery, companionsQuery, dataUrlToBlob, type Companion } from "@/lib/vip";

// One drawing per companion at a time, even if the view re-mounts.
const inFlight = new Map<string, Promise<void>>();
const previews = new Map<string, { url: string; final: boolean }>();
const listeners = new Map<string, Set<() => void>>();
const notify = (id: string) => listeners.get(id)?.forEach((fn) => fn());

/** Drops the cached drawing so the companion is drawn again from its current characteristics. */
export function forgetDrawing(id: string) {
  previews.delete(id);
  notify(id);
}

async function drawCompanion(c: Companion, userId: string, onSaved: () => void) {
  const existing = inFlight.get(c.id);
  if (existing) return existing;
  const job = (async () => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    let finalUrl = "";
    await streamImage(
      "/api/companion-image",
      { companionId: c.id },
      (url, final) => {
        previews.set(c.id, { url, final });
        if (final) finalUrl = url;
        notify(c.id);
      },
      undefined,
      token ? { Authorization: `Bearer ${token}` } : undefined,
    );
    if (!finalUrl) throw new Error("no image");
    const path = `${userId}/${c.id}-${Date.now()}.png`;
    const blob = await dataUrlToBlob(finalUrl);
    const up = await supabase.storage.from("companions").upload(path, blob, { contentType: "image/png", upsert: true });
    if (up.error) throw up.error;
    const { error } = await supabase.from("companions").update({ image_path: path }).eq("id", c.id);
    if (error) throw error;
    onSaved();
  })().finally(() => inFlight.delete(c.id));
  inFlight.set(c.id, job);
  return job;
}

/**
 * The companion's pixel-art picture. When it has none yet and `autoDraw` is set,
 * it is drawn once by AI, saved to the account, and shown on every visit after that.
 */
export function CompanionSprite({
  companion,
  userId,
  autoDraw = false,
  className,
  animate = false,
}: {
  companion: Companion;
  userId: string;
  autoDraw?: boolean;
  className?: string;
  animate?: boolean;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const signed = useQuery(companionImageQuery(companion.image_path));
  const [, force] = useState(0);
  const [error, setError] = useState(false);
  const preview = previews.get(companion.id);
  const drawing = inFlight.has(companion.id);

  useEffect(() => {
    const set = listeners.get(companion.id) ?? new Set();
    const fn = () => force((n) => n + 1);
    set.add(fn);
    listeners.set(companion.id, set);
    return () => {
      set.delete(fn);
    };
  }, [companion.id]);

  const start = () => {
    setError(false);
    drawCompanion(companion, userId, () => qc.invalidateQueries({ queryKey: companionsQuery(userId).queryKey }))
      .catch(() => setError(true))
      .finally(() => force((n) => n + 1));
    force((n) => n + 1);
  };

  useEffect(() => {
    if (autoDraw && !companion.image_path && !inFlight.has(companion.id) && !error) start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoDraw, companion.id, companion.image_path]);

  const src = signed.data ?? preview?.url ?? null;
  const partial = !signed.data && preview && !preview.final;
  const Icon = companion.kind === "animal" ? PawPrint : UserRound;

  return (
    <div className={cn("relative grid place-items-center overflow-hidden rounded-3xl border border-border bg-accent", className)}>
      {src ? (
        <img
          src={src}
          alt={companion.name}
          className={cn(
            "pixelated size-full object-cover transition-[filter] duration-500",
            partial ? "blur-2xl" : "blur-0",
            animate && !partial && "animate-bob",
          )}
        />
      ) : (
        <Icon className={cn("size-1/3 text-primary/70", drawing && "animate-ember")} />
      )}
      {autoDraw && drawing && (
        <span className="absolute inset-x-2 bottom-2 rounded-full bg-background/80 px-3 py-1 text-center text-xs text-muted-foreground backdrop-blur">
          {t("vipDrawing")}
        </span>
      )}
      {autoDraw && error && !drawing && !src && (
        <div className="absolute inset-x-2 bottom-2 flex flex-col items-center gap-1.5 rounded-2xl bg-background/85 p-2 text-center text-xs backdrop-blur">
          <span>{t("vipDrawFail")}</span>
          <button type="button" onClick={start} className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-primary-foreground">
            <RefreshCw className="size-3" /> {t("vipDrawRetry")}
          </button>
        </div>
      )}
    </div>
  );
}
