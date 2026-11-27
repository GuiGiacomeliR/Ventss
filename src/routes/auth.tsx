import { createFileRoute, useHydrated, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useI18n } from "@/lib/i18n";
import { LANGUAGE_CODES, languageName } from "@/lib/locales";
import { AppearancePicker } from "@/components/profile/AppearancePicker";
import { DEFAULT_CUSTOM, storedAppearance, storedCustomColors, type AppMode, type AppTheme, type CustomColors } from "@/lib/theme";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signin" } =>
    s["mode"] === "signin" ? { mode: "signin" } : {},
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — Ventss" },
      { name: "description", content: "Crie sua conta no Ventss para conversar com seu terapeuta virtual." },
      { property: "og:title", content: "Entrar ou criar conta — Ventss" },
      { property: "og:description", content: "Crie sua conta no Ventss para conversar com seu terapeuta virtual." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const field =
  "w-full rounded-xl border border-border bg-card/50 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";

function AuthPage() {
  const search = Route.useSearch();
  const signin = search.mode === "signin";
  const navigate = useNavigate();
  const { t, lang, setLang } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  // Chosen here before the account exists; the profile step saves it.
  const [theme, setTheme] = useState<AppTheme>("default");
  const [mode, setMode] = useState<AppMode>("dark");
  const [custom, setCustom] = useState<CustomColors>(DEFAULT_CUSTOM);
  // Language names come from the browser; the server's list differs, so fill it after load.
  const hydrated = useHydrated();
  const languages = useMemo(
    () => (hydrated ? LANGUAGE_CODES : LANGUAGE_CODES.filter((c) => c === lang)).map((c) => ({ code: c, name: languageName(c) })),
    [hydrated, lang],
  );

  useEffect(() => {
    const saved = storedAppearance();
    setTheme(saved.theme);
    setMode(saved.mode);
    setCustom(storedCustomColors());
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/chat", replace: true });
    });
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (signin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/chat" });
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) navigate({ to: "/chat" });
        else setSent(true);
      }
    } catch (err) {
      toast.error((err as Error).message || t("authError"));
    } finally {
      setBusy(false);
    }
  };

  const social = async (provider: "google" | "apple") => {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) {
      toast.error(t("authError"));
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/chat" });
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-hearth px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-4 flex justify-end">
          <select
            aria-label={t("siteLanguage")}
            value={LANGUAGE_CODES.includes(lang) ? lang : (lang.split("-")[0] ?? lang)}
            onChange={(e) => setLang(e.target.value)}
            className="rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs text-foreground"
          >
            {!LANGUAGE_CODES.includes(lang) && !LANGUAGE_CODES.includes(lang.split("-")[0] ?? lang) && (
              <option value={lang}>{languageName(lang)}</option>
            )}
            {languages.map((l) => (
              <option key={l.code} value={l.code}>{l.name}</option>
            ))}
          </select>
        </div>
        <div className="rounded-3xl border border-border bg-background/80 p-6 sm:p-8">
          <Logo label="Ventss" className="mx-auto mb-4 size-14 rounded-2xl shadow-ember" />
          <h1 className="text-center font-display text-2xl font-medium">{signin ? t("signInTitle") : t("signUpTitle")}</h1>
          <p className="mt-1 mb-6 text-center text-sm text-muted-foreground">{t("tagline")}</p>

          {sent ? (
            <p className="rounded-xl bg-card p-4 text-sm leading-6">{t("checkEmail")}</p>
          ) : (
            <>
              <div className="space-y-2.5">
                <button onClick={() => social("google")} className="w-full rounded-xl border border-border bg-card/60 py-2.5 text-sm font-medium hover:bg-card">
                  {t("continueGoogle")}
                </button>
                <button onClick={() => social("apple")} className="w-full rounded-xl border border-border bg-card/60 py-2.5 text-sm font-medium hover:bg-card">
                  {t("continueApple")}
                </button>
              </div>
              <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />{t("or")}<span className="h-px flex-1 bg-border" />
              </div>
              <form onSubmit={submit} className="space-y-3">
                <input type="email" required autoComplete="email" placeholder={t("email")} className={field} value={email} onChange={(e) => setEmail(e.target.value)} />
                <input type="password" required minLength={6} autoComplete={signin ? "current-password" : "new-password"} placeholder={`${t("password")} · ${t("passwordHint")}`} className={field} value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="submit" disabled={busy} className="w-full rounded-xl bg-ember py-3 text-sm font-semibold text-primary-foreground shadow-ember disabled:opacity-60">
                  {signin ? t("signIn") : t("createAccount")}
                </button>
              </form>
              {!signin && (
                <div className="mt-6 border-t border-border pt-5">
                  <p className="text-sm font-semibold">{t("appearance")}</p>
                  <p className="mb-3 text-xs text-muted-foreground">{t("appearanceLater")}</p>
                  <AppearancePicker theme={theme} mode={mode} custom={custom} onTheme={setTheme} onMode={setMode} onCustom={setCustom} />
                </div>
              )}
            </>
          )}

          <p className="mt-5 text-center text-sm text-muted-foreground">
            {signin ? t("noAccount") : t("haveAccount")}{" "}
            <button
              className="font-medium text-ember"
              onClick={() => {
                setSent(false);
                navigate({ to: "/auth", search: signin ? {} : { mode: "signin" } });
              }}
            >
              {signin ? t("createAccount") : t("signIn")}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
