import { createOpenAI } from "@ai-sdk/openai";
import { streamText, type ModelMessage } from "ai";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { ASSISTANT_INSTRUCTIONS } from "./assistant-prompt.server";
import type { Database } from "@/integrations/supabase/types";
const GROQ_URL = "https://api.groq.com/openai/v1";
import { FREE_MESSAGES_PER_CONVERSATION, modelFor } from "./plan";

const Body = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(20000),
      }),
    )
    .min(1)
    .max(60),
});

export type ChatEvent =
  | { type: "delta"; text: string }
  | { type: "error"; message: string }
  | { type: "done" };

export function friendlyError(err: unknown, lang: string): string {
  const pt = lang.toLowerCase().startsWith("pt");
  const status =
    (err as { statusCode?: number })?.statusCode ??
    (err as { lastError?: { statusCode?: number } })?.lastError?.statusCode;
  if (status === 401)
    return pt
      ? "A conexão com a Groq precisa ser verificada pelo dono do site."
      : "The site owner needs to check the Groq connection.";
  if (status === 402)
    return pt
      ? "O saldo da Groq precisa ser verificado pelo dono do site para o assistente voltar a responder."
      : "The site owner needs to check the Groq balance before the assistant can reply.";
  if (status === 429)
    return pt ? "Muitas mensagens em pouco tempo. Espere um instante e tente de novo." : "Too many messages at once. Wait a moment and try again.";
  if (status === 403)
    return pt
      ? "O assistente está temporariamente bloqueado neste site. O dono do site precisa verificar as configurações de IA."
      : "The assistant is temporarily blocked on this site. The site owner needs to check the AI settings.";
  console.error("Groq request failed", { status });
  return pt ? "O assistente não conseguiu responder agora. Tente novamente." : "The assistant couldn't reply right now. Please try again.";
}

export function displayName(code: string, type: "language" | "region"): string {
  try {
    return new Intl.DisplayNames(["pt-BR"], { type }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Verifies the caller's session and returns their profile (or null when signed out). */
export async function loadCaller(request: Request) {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!url || !key || token.split(".").length !== 3) return null;
  const supabase = createClient<Database>(url, key, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims?.sub) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, language, country, birth_date, about, gender")
    .eq("id", data.claims.sub)
    .maybeSingle();
  return { userId: data.claims.sub, profile, supabase };
}

export function personContext(p: NonNullable<Awaited<ReturnType<typeof loadCaller>>>["profile"]): string {
  if (!p) return "";
  const lines = [
    `- Idioma escolhido: ${displayName(p.language, "language")} (${p.language}). Responda SEMPRE nesse idioma, mesmo que estas instruções estejam em português.`,
  ];
  if (p.display_name) lines.push(`- Nome: ${p.display_name}`);
  if (p.country) lines.push(`- País: ${displayName(p.country, "region")}. Quando as regras de [AVISOS E SEGURANÇA] permitirem indicar ajuda, use o serviço de apoio emocional ou emergência desse país (no Brasil, o CVV 188).`);
  const genders: Record<string, string> = { female: "feminino", male: "masculino", nonbinary: "não-binário (use linguagem neutra)", other: "outro" };
  if (p.gender && genders[p.gender]) lines.push(`- Gênero: ${genders[p.gender]}. Use as concordâncias de gênero adequadas.`);
  else if (p.gender && p.gender !== "prefer_not") lines.push(`- Gênero (descrito pela pessoa): ${p.gender.slice(0, 40)}. Use as concordâncias de gênero adequadas.`);
  if (p.birth_date) lines.push(`- Data de nascimento: ${p.birth_date}`);
  if (p.about) lines.push(`- Sobre a pessoa (escrito por ela): ${p.about}`);
  return `\n\n[SOBRE A PESSOA COM QUEM VOCÊ CONVERSA]\n${lines.join("\n")}`;
}

export const sse = (e: ChatEvent) => `data: ${JSON.stringify(e)}\n\n`;
export const SSE_HEADERS = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-store",
};

export async function handleChat(request: Request): Promise<Response> {
  const caller = await loadCaller(request);
  if (!caller) return Response.json({ error: "unauthorized" }, { status: 401 });
  const lang = caller.profile?.language ?? "pt-BR";

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await request.json());
  } catch {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }

  const { data: unlimited } = await caller.supabase.rpc("has_unlimited", { _user_id: caller.userId });
  const pt = lang.toLowerCase().startsWith("pt");
  if (!unlimited && body.messages.filter((m) => m.role === "user").length > FREE_MESSAGES_PER_CONVERSATION) {
    return new Response(
      sse({ type: "error", message: pt ? "Você chegou ao limite de 20 mensagens desta conversa no plano grátis. Assine o Ilimitado para continuar." : "You reached the free plan's 20-message limit for this conversation. Get Unlimited to continue." }) + sse({ type: "done" }),
      { headers: SSE_HEADERS },
    );
  }

  const apiKey = process.env["GROQ_API_KEY"];
  if (!apiKey) {
    console.error("GROQ_API_KEY missing");
    return new Response(
      sse({ type: "error", message: "O assistente ainda não está configurado." }) + sse({ type: "done" }),
      { headers: SSE_HEADERS },
    );
  }

  const provider = createOpenAI({
    baseURL: GROQ_URL,
    apiKey,
  });

  const messages: ModelMessage[] = body.messages
    .filter((m) => m.content.trim())
    .map((m) => ({ role: m.role, content: m.content }));

  const result = streamText({
    model: provider.chat(modelFor(!!unlimited)),
    system:
      ASSISTANT_INSTRUCTIONS +
      personContext(caller.profile) +
      `\n\n[ANDAMENTO DA CONVERSA]\n- Esta é a mensagem número ${messages.filter((m) => m.role === "user").length} da pessoa nesta conversa.`,
    messages,
    abortSignal: request.signal,
    maxRetries: 0,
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
