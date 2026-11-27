import { createFileRoute } from "@tanstack/react-router";
import { handleCompanionChat } from "@/lib/companion.server";

export const Route = createFileRoute("/api/companion-chat")({
  server: { handlers: { POST: ({ request }) => handleCompanionChat(request) } },
});
