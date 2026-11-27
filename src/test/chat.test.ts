import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  chat: vi.fn(() => "groq-model"),
  provider: vi.fn(),
  stream: vi.fn(),
  claims: vi.fn(),
  rpc: vi.fn(),
}));
vi.mock("@ai-sdk/openai", () => ({ createOpenAI: mocks.provider }));
vi.mock("ai", () => ({ streamText: mocks.stream }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: { getClaims: mocks.claims },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { language: "pt-BR" } }) }) }) }),
    rpc: mocks.rpc,
  }),
}));

import { friendlyError, handleChat } from "@/lib/chat.server";

afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe("Groq chat", () => {
  it.each([
    [false, "openai/gpt-oss-20b"],
    [true, "openai/gpt-oss-120b"],
  ])("streams replies with the correct plan model (%s)", async (unlimited, model) => {
    vi.stubEnv("SUPABASE_URL", "https://example.test");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "test-public");
    vi.stubEnv("GROQ_API_KEY", "test-only-credential");
    mocks.claims.mockResolvedValue({ data: { claims: { sub: "test-user" } } });
    mocks.rpc.mockResolvedValue({ data: unlimited });
    mocks.provider.mockReturnValue({ chat: mocks.chat });
    mocks.stream.mockReturnValue({ fullStream: (async function* () {
      yield { type: "text-delta", text: "Estou aqui para ouvir você." };
    })() });
    const response = await handleChat(new Request("https://example.test/api/chat", {
      method: "POST", headers: { authorization: "Bearer a.b.c", "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "Estou cansado." }] }),
    }));
    expect(mocks.provider).toHaveBeenCalledWith({ baseURL: "https://api.groq.com/openai/v1", apiKey: "test-only-credential" });
    expect(mocks.chat).toHaveBeenCalledWith(model);
    expect(mocks.stream.mock.calls[0]?.[0]).toMatchObject({ system: expect.stringContaining("pt-BR"), messages: [{ role: "user", content: "Estou cansado." }] });
    expect(await response.text()).toBe('data: {"type":"delta","text":"Estou aqui para ouvir você."}\n\ndata: {"type":"done"}\n\n');
  });

  it("rejects signed-out callers without contacting Groq", async () => {
    const response = await handleChat(new Request("https://example.test/api/chat", { method: "POST" }));
    expect(response.status).toBe(401);
    expect(mocks.provider).not.toHaveBeenCalled();
  });

  it("explains an invalid Groq connection without exposing provider details", () => {
    expect(friendlyError({ statusCode: 401 }, "pt-BR")).toBe("A conexão com a Groq precisa ser verificada pelo dono do site.");
  });
});