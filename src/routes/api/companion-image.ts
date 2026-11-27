import { createFileRoute } from "@tanstack/react-router";
import { handleCompanionImage } from "@/lib/companion.server";

export const Route = createFileRoute("/api/companion-image")({
  server: { handlers: { POST: ({ request }) => handleCompanionImage(request) } },
});
