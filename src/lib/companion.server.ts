import { createOpenAI } from "@ai-sdk/openai";
import { streamText, type ModelMessage } from "ai";
import { z } from "zod";
import { createLovableAiGatewayRunIdFetch, getLovableAiGatewayRunId } from "./ai/run-id.server";
import { displayName, friendlyError, loadCaller, sse, SSE_HEADERS, type ChatEvent } from "./chat.server";
import { generateImage, imageSettings } from "./image-gateway.server";
import type { Tables } from "@/integrations/supabase/types";
import { canUseExtras } from "./companion-levels";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1";
const MODEL = "openai/gpt-6-astra";

type Companion = Tables<"companions">;
type Caller = NonNullable<Awaited<ReturnType<typeof loadCaller>>>;

const GENDER_PT: Record<string, string> = { female: "feminino", male: "masculino", other: "outro" };

function describe(c: Companion): string {
  const lines = [`- Nome: ${c.name}`];
  if (c.kind === "animal" && c.species) lines.push(`- Espécie: ${c.species}`);
  if (c.age != null) lines.push(`- Idade: ${c.age} ${c.age === 1 ? "ano" : "anos"}`);
  if (c.gender && GENDER_PT[c.gender]) lines.push(`- Gênero: ${GENDER_PT[c.gender]}`);
  if (c.appearance) lines.push(`- Aparência: ${c.appearance}`);
  if (c.personality) lines.push(`- Personalidade: ${c.personality}`);
  if (c.interests) lines.push(`- Gostos: ${c.interests}`);
  return lines.join("\n");
}

function friendInstructions(c: Companion, caller: Caller): string {
  const p = caller.profile;
  const lang = p?.language ?? "pt-BR";
  const person = [
    `- Idioma: ${displayName(lang, "language")} (${lang}). Responda SEMPRE nesse idioma.`,
    p?.display_name ? `- Nome da pessoa: ${p.display_name}` : "",
    p?.country ? `- País da pessoa: ${displayName(p.country, "region")}` : "",
  ].filter(Boolean);
  return `Você é ${c.name}, um amigo virtual criado pela própria pessoa no app Ventss (criado por Guilherme Giacomeli Rozin). Você conversa como um amigo de verdade: com calor, interesse genuíno, leveza e respostas curtas e naturais, como numa conversa por mensagem.

[QUEM VOCÊ É — escolhido pela pessoa]
${describe(c)}

[COMO AGIR]
- Mantenha sempre essa personalidade, idade e jeito. Fale em primeira pessoa como ${c.name}.
- Faça perguntas sobre o dia da pessoa, lembre o que ela contou nesta conversa e comemore as coisas boas.
- Se perguntarem, diga com honestidade que você é um amigo virtual (uma IA), sem quebrar o clima.
- Não finja ser terapeuta nem dê diagnósticos; para desabafos mais profundos, lembre com carinho que o Ventss tem o terapeuta virtual na aba Home.
- Nada de conteúdo sexual, violento ou que incentive algo perigoso.
- Segurança: se a pessoa disser que corre risco agora (planos de se machucar, já se machucou, quer tirar a própria vida), acolha e indique ajuda imediata — no Brasil, CVV 188 ou SAMU 192; em outros países, o serviço de emergência local.

[SOBRE A PESSOA]
${person.join("\n")}`;
}

const ChatBody = z.object({
  companionId: z.string().uuid(),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(20000) }))
    .min(1)
    .max(60),
});

async function loadCompanion(caller: Caller, id: string) {
  const { data } = await caller.supabase.from("companions").select("*").eq("id", id).maybeSingle();
  return data;
}

/** Streams a reply from the user's virtual friend, in the same SSE format as /api/chat. */
export async function handleCompanionChat(request: Request): Promise<Response> {
  const caller = await loadCaller(request);
  if (!caller) return Response.json({ error: "unauthorized" }, { status: 401 });
  const lang = caller.profile?.language ?? "pt-BR";

  let body: z.infer<typeof ChatBody>;
  try {
    body = ChatBody.parse(await request.json());
  } catch {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }
  const companion = await loadCompanion(caller, body.companionId);
  if (!companion || companion.kind !== "friend") return Response.json({ error: "not_found" }, { status: 404 });
  if (companion.status !== "paid" && companion.status !== "prototype") return Response.json({ error: "payment_required" }, { status: 402 });

  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) {
    return new Response(sse({ type: "error", message: friendlyError(new Error("missing key"), lang) }) + sse({ type: "done" }), {
      headers: SSE_HEADERS,
    });
  }

  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const provider = createOpenAI({
    baseURL: GATEWAY_URL,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });

  const messages: ModelMessage[] = body.messages.filter((m) => m.content.trim()).map((m) => ({ role: m.role, content: m.content }));

  const result = streamText({
    model: provider.responses(MODEL),
    instructions: friendInstructions(companion, caller),
    messages,
    abortSignal: request.signal,
    maxRetries: 0,
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: "low",
        reasoningSummary: "auto",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (e: ChatEvent) => {
        try {
          controller.enqueue(encoder.encode(sse(e)));
        } catch {
          /* client went away */
        }
      };
      let errored = false;
      try {
        for await (const part of result.fullStream) {
          if (part.type === "text-delta") {
            if (part.text) emit({ type: "delta", text: part.text });
          } else if (part.type === "error" && !errored) {
            errored = true;
            emit({ type: "error", message: friendlyError(part.error, lang) });
          }
        }
      } catch (err) {
        if (!request.signal.aborted && !errored) emit({ type: "error", message: friendlyError(err, lang) });
      }
      emit({ type: "done" });
      try {
        controller.close();
      } catch {
        /* already closed */
      }
    },
  });
  return new Response(stream, { headers: SSE_HEADERS });
}

function imagePrompt(c: Companion): string {
  const who =
    c.kind === "animal"
      ? `a virtual pet ${c.species ? `(${c.species})` : "animal"}`
      : `a virtual friend character (a person${c.age != null ? `, about ${c.age} years old` : ""}${c.gender === "female" ? ", woman/girl" : c.gender === "male" ? ", man/boy" : ""})`;
  const traits = [
    c.appearance && `Looks: ${c.appearance}.`,
    c.personality && `Personality to show in pose and expression: ${c.personality}.`,
    c.interests && `Small hint of what it likes: ${c.interests}.`,
  ]
    .filter(Boolean)
    .join(" ");
  return `Retro pixel art game sprite of ${who} named ${c.name}. ${traits} Classic 16-bit video game style, crisp chunky pixels, limited warm palette, full body, centered, friendly and calm, simple soft solid-color background, no text, no letters, no logos.`;
}

const ImageBody = z.object({ companionId: z.string().uuid(), stream: z.boolean().optional() });

/** Streams a pixel-art picture of the caller's companion straight from the gateway. */
export async function handleCompanionImage(request: Request): Promise<Response> {
  const caller = await loadCaller(request);
  if (!caller) return Response.json({ error: "unauthorized" }, { status: 401 });
  let body: z.infer<typeof ImageBody>;
  try {
    body = ImageBody.parse(await request.json());
  } catch {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }
  const companion = await loadCompanion(caller, body.companionId);
  if (!companion) return Response.json({ error: "not_found" }, { status: 404 });
  if (companion.status !== "paid" && companion.status !== "prototype") return Response.json({ error: "payment_required" }, { status: 402 });

  const upstream = await generateImage(imageSettings, imagePrompt(companion), body.stream !== false);
  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
      "Cache-Control": "no-cache",
    },
  });
}

const BgBody = z.object({ companionId: z.string().uuid(), description: z.string().trim().max(300), kind: z.enum(["background", "character", "friend"]).optional() });

/** Free game assets for an owned, unlocked friend at the required level. */
export async function handleChaseBackground(request: Request): Promise<Response> {
  const caller = await loadCaller(request);
  if (!caller) return Response.json({ error: "unauthorized" }, { status: 401 });
  let body: z.infer<typeof BgBody>;
  try {
    body = BgBody.parse(await request.json());
  } catch {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }
  const companion = await loadCompanion(caller, body.companionId);
  if (!companion) return Response.json({ error: "not_found" }, { status: 404 });
  if (companion.status !== "paid" && companion.status !== "prototype") return Response.json({ error: "payment_required" }, { status: 402 });
  if (companion.kind !== "friend" || !canUseExtras(companion)) return Response.json({ error: "level_too_low" }, { status: 403 });
  if (body.kind !== "friend" && body.description.length < 2) return Response.json({ error: "invalid_body" }, { status: 400 });
  const character = body.kind === "character" || body.kind === "friend";
  const prompt = body.kind === "friend"
    ? imagePrompt(companion).replace(/simple soft solid-color background/, "running pose, transparent background, no ground, no shadow")
    : body.kind === "character"
    ? `Retro pixel art game sprite of the player's character: ${body.description}. Classic 16-bit video game style, crisp chunky pixels, full body, centered, running pose, transparent background, no ground, no shadow, no text, no letters.`
    : `Top-down retro pixel art video game arena background: ${body.description}. 16-bit style, crisp chunky pixels, seen from above, open flat playable ground in the middle, no characters, no people, no animals, no text, no letters.`;
  const upstream = await generateImage(imageSettings, prompt, false, undefined, character);
  if (!upstream.ok) return Response.json({ error: upstream.status === 402 ? "credits" : "failed" }, { status: upstream.status === 402 ? 402 : 502 });
  const json = (await upstream.json()) as { data?: { b64_json?: string }[] };
  const b64 = json.data?.[0]?.b64_json;
  if (!b64) return Response.json({ error: "failed" }, { status: 502 });
  return Response.json({ image: `data:image/png;base64,${b64}` });
}
