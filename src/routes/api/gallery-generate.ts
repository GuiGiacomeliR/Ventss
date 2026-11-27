import { createFileRoute } from "@tanstack/react-router";
import { handleGalleryGenerate } from "@/lib/gallery-generate.server";

export const Route = createFileRoute("/api/gallery-generate")({
  server: { handlers: { POST: ({ request }) => handleGalleryGenerate(request) } },
});
