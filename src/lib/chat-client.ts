import { supabase } from "@/integrations/supabase/client";

export type StreamEvent =
  | { type: "delta"; text: string }
  | { type: "error"; message: string }
  | { type: "done" };

export type HistoryMessage = { role: "user" | "assistant"; content: string };

export async function streamChat(
  messages: HistoryMessage[],
  onEvent: (e: StreamEvent) => void,
  opts: { signal?: AbortSignal; failMessage: string; endpoint?: string; extra?: Record<string, unknown> },
) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const res = await fetch(opts.endpoint ?? "/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ ...opts.extra, messages }),
    signal: opts.signal ?? null,
  });

  if (!res.ok || !res.body) {
    onEvent({ type: "error", message: opts.failMessage });
    onEvent({ type: "done" });
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const chunk = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      if (!chunk.startsWith("data:")) continue;
      try {
        onEvent(JSON.parse(chunk.slice(5).trim()));
      } catch {
        /* ignore */
      }
    }
  }
}
