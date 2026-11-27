import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Logo } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ventss — seu terapeuta virtual" },
      {
        name: "description",
        content:
          "Cansou de não ter ninguém para conversar? Com o Ventss você tem seu próprio terapeuta virtual grátis, num ambiente escuro e aconchegante.",
      },
      { property: "og:title", content: "Ventss — seu terapeuta virtual" },
      {
        property: "og:description",
        content: "Cansou de não ter ninguém para conversar? Com o Ventss você tem seu próprio terapeuta virtual grátis.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Welcome,
});

function Welcome() {
  const { t } = useI18n();
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/chat", replace: true });
    });
  }, [navigate]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-hearth px-4 text-center">
      <Logo label="Ventss" className="mb-6 size-22 rounded-3xl shadow-ember" />
      <p className="mb-2 text-sm font-medium tracking-wide text-ember">Ventss · {t("tagline")}</p>
      <h1 className="max-w-xl font-display text-4xl font-medium tracking-tight sm:text-5xl">{t("welcomeHeadline")}</h1>
      <p className="mt-4 max-w-md text-muted-foreground">{t("welcomeBody")}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link to="/auth" className="rounded-full bg-ember px-7 py-3 text-sm font-semibold text-primary-foreground shadow-ember">
          {t("createAccount")}
        </Link>
        <Link to="/auth" search={{ mode: "signin" }} className="rounded-full border border-border px-7 py-3 text-sm font-medium hover:bg-card">
          {t("haveAccountSignIn")}
        </Link>
      </div>
    </div>
  );
}
