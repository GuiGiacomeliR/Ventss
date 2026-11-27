import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { profileQuery } from "@/lib/chat-data";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [
    { title: "Perfil — Ventss" },
    { name: "description", content: "Seu perfil e suas informações no Ventss." },
    { property: "og:title", content: "Perfil — Ventss" },
    { property: "og:description", content: "Seu perfil e suas informações no Ventss." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = Route.useRouteContext();
  const { t } = useI18n();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery(profileQuery(user.id));

  return (
    <div className="min-h-dvh bg-hearth px-4 py-10">
      <div className="mx-auto max-w-lg">
        <Link to="/chat" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> {t("back")}
        </Link>
        <div className="rounded-3xl border border-border bg-background/80 p-6 sm:p-8">
          <h1 className="mb-1 font-display text-2xl font-medium">{t("profileTitle")}</h1>
          <p className="mb-6 text-sm text-muted-foreground">{user.email}</p>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">{t("loading")}</p>
          ) : (
            <ProfileForm userId={user.id} profile={data} submitLabel={t("save")} showAppearance={false} onDone={() => navigate({ to: "/chat" })} />
          )}
        </div>
      </div>
    </div>
  );
}
