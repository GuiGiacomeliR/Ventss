export type ImageConfig = { model: string; apiKey?: string };

/** Free image generation via Cloudflare Workers AI (FLUX.1 schnell). Token is server-only. */
const CF_ACCOUNT_ID = "3d13a5e123e063ae1b5a0cf12a8d39ca";
export const imageSettings: ImageConfig = { model: "@cf/black-forest-labs/flux-1-schnell" };

/**
 * Returns an OpenAI-images-compatible Response so existing callers keep working:
 * stream=true → one SSE `image_generation.completed` event; otherwise `{ data: [{ b64_json }] }`.
 * FLUX has no transparent backgrounds, so `transparent` only shapes the prompt upstream.
 */
export async function generateImage(config: ImageConfig, prompt: string, stream = true, signal?: AbortSignal, _transparent = false): Promise<Response> {
  const token = process.env["CLOUDFLARE_API_TOKEN"];
  if (!token) return Response.json({ error: "missing_key" }, { status: 500 });
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/${config.model}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, steps: 6 }),
    signal: signal ?? null,
  });
  if (!res.ok) {
    const text = await res.text();
    console.error(`Cloudflare image failed [${res.status}]: ${text}`);
    return new Response(text, { status: res.status === 429 ? 429 : 502 });
  }
  const json = (await res.json()) as { result?: { image?: string } };
  const b64 = json.result?.image;
  if (!b64) return Response.json({ error: "failed" }, { status: 502 });
  if (!stream) return Response.json({ data: [{ b64_json: b64 }] });
  const sse = `event: image_generation.completed\ndata: ${JSON.stringify({ type: "image_generation.completed", b64_json: b64 })}\n\n`;
  return new Response(sse, { headers: { "Content-Type": "text/event-stream" } });
}
