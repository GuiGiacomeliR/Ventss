import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  error?: boolean;
};

export type Conversation = {
  id: string;
  title: string;
  deleted_at: string | null;
  archived_at: string | null;
  updated_at: string;
};

export type Profile = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  language: string;
  country: string | null;
  birth_date: string | null;
  about: string | null;
  onboarded: boolean;
  theme: string;
  mode: string;
  gender: string | null;
  custom_colors?: unknown;
  settings?: unknown;
};

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export function titleFrom(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 42 ? clean.slice(0, 42).trimEnd() + "…" : clean || "…";
}

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const conversationsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["conversations", userId],
    queryFn: async (): Promise<Conversation[]> => {
      const { data, error } = await supabase
        .from("conversations")
        .select("id, title, deleted_at, archived_at, updated_at")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

// Messages are written into the cache while a reply streams, so the cache is the
// source of truth after the first load (staleTime Infinity prevents refetches
// from wiping an in-progress reply).
export const messagesQuery = (conversationId: string) =>
  queryOptions({
    queryKey: ["messages", conversationId],
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<ChatMessage[]> => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, role, content")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data.map((m) => ({ id: m.id, role: m.role as ChatMessage["role"], content: m.content }));
    },
  });

/** Profile photos live in a private bucket; Google/Apple photos are plain URLs. */
export const avatarQuery = (value: string | null | undefined) =>
  queryOptions({
    queryKey: ["avatar", value ?? ""],
    enabled: !!value,
    staleTime: 50 * 60 * 1000,
    queryFn: async (): Promise<string | null> => {
      if (!value) return null;
      if (/^https?:\/\//.test(value)) return value;
      const { data, error } = await supabase.storage.from("avatars").createSignedUrl(value, 3600);
      if (error) return null;
      return data.signedUrl;
    },
  });
