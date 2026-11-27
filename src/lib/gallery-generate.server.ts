import { loadCaller } from "./chat.server";
import { generateImage, imageSettings } from "./image-gateway.server";

const THEME_EN: Record<string, string> = {
  espacos: "a cozy calm interior space", natureza: "calm green nature, plants and forest", agua: "calm water, lake or gentle sea",
  animais: "a calm majestic animal in nature (not cute, serene)", ceu: "a peaceful sky, clouds or stars",
};

/** Makes one new calming picture about the buyer's chosen Imgs themes (paid custom Imgs only). */
export async function handleGalleryGenerate(request: Request): Promise<Response> {
  const caller = await loadCaller(request);
  if (!caller) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { data: row } = await caller.supabase.from("gallery_custom").select("status, themes, paid_until").eq("user_id", caller.userId).maybeSingle();
  const active = row?.status === "paid" && (!row.paid_until || new Date(row.paid_until) > new Date());
  if (!active) return Response.json({ error: "payment_required" }, { status: 402 });
  const themes = (row.themes ?? []) as string[];
  const subjects = [
    ...themes.filter((t) => t.startsWith("other:")).map((t) => t.slice(6).slice(0, 80)),
    ...themes.map((t) => THEME_EN[t]).filter(Boolean),
  ];
  if (subjects.length === 0) return Response.json({ error: "no_themes" }, { status: 400 });
  const subject = subjects[Math.floor(Math.random() * subjects.length)];
  const prompt = `Beautiful calming photograph of ${subject}. Soft natural light, peaceful, relaxing mood, highly detailed, no text, no letters, no watermark.`;
  const upstream = await generateImage(imageSettings, prompt, false);
  if (!upstream.ok) return Response.json({ error: "failed" }, { status: 502 });
  const json = (await upstream.json()) as { data?: { b64_json?: string }[] };
  const b64 = json.data?.[0]?.b64_json;
  if (!b64) return Response.json({ error: "failed" }, { status: 502 });
  return Response.json({ image: `data:image/jpeg;base64,${b64}` });
}
