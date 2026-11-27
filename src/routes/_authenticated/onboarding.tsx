import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { PlanDialog, usePlan } from "@/components/plan/PlanDialog";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { profileQuery } from "@/lib/chat-data";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({ meta: [
    { title: "Seu perfil — Ventss" },
    { name: "description", content: "Complete seu perfil para começar a conversar no Ventss." },
    { property: "og:title", content: "Seu perfil — Ventss" },
    { property: "og:description", content: "Complete seu perfil para começar a conversar no Ventss." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: Onboarding,
});

function Onboarding() {
  const { user } = Route.useRouteContext();
  const { t } = useI18n();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery(profileQuery(user.id));
  const [profileComplete, setProfileComplete] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const unlimited = usePlan(user.id);

  return (
    <div className="min-h-dvh bg-hearth px-4 py-10">
      <div className="mx-auto max-w-lg rounded-3xl border border-border bg-background/80 p-6 sm:p-8">
        <Logo label="Ventss" className="mx-auto mb-4 size-12 rounded-xl" />
        <h1 className="font-display text-2xl font-medium">{t(profileComplete ? "vipPlanTitle" : "completeTitle")}</h1>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">{t(profileComplete ? "vipPlanBody" : "completeDesc")}</p>
        {profileComplete ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{t(unlimited ? "vipPlanActive" : "vipPlanFree")}</p>
            {!unlimited && (
              <Button className="w-full" onClick={() => setPlanOpen(true)}>
                <Sparkles className="size-4" />{t("vipPlanSubscribe")}
              </Button>
            )}
            <Button variant="outline" className="w-full" onClick={() => navigate({ to: "/chat" })}>
              {t(unlimited ? "start" : "vipPlanContinueFree")}
            </Button>
          </div>
        ) : isLoading ? (
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        ) : (
          <ProfileForm userId={user.id} profile={data} submitLabel={t("start")} onDone={() => setProfileComplete(true)} />
        )}
      </div>
      <PlanDialog open={planOpen} onOpenChange={setPlanOpen} unlimited={unlimited} />
    </div>
  );
}
