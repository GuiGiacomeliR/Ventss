import { createFileRoute } from "@tanstack/react-router";
import { handleChaseBackground } from "@/lib/companion.server";

export const Route = createFileRoute("/api/chase-background")({
  server: { handlers: { POST: ({ request }) => handleChaseBackground(request) } },
});
