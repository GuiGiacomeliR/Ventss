import { Mail, Phone } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export const HELP_PHONE = "+5565999598884";
const PHONE_LABEL = "+55 (65) 99959-8884";
export const HELP_EMAIL = "Ventss.official@gmail.com";

/** Help tab: how to contact the app's owner. */
export function HelpView() {
  const { t } = useI18n();
  const item = "flex items-center gap-3 rounded-2xl border border-border bg-card/40 px-4 py-4 hover:border-primary/60";
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-xl px-4 py-8">
        <h1 className="font-display text-2xl font-medium">{t("vipHelpTitle")}</h1>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">{t("vipHelpDesc")}</p>
        <div className="space-y-3">
          <a href={`tel:${HELP_PHONE}`} className={item}><Phone className="size-5 text-primary" /> <span className="text-lg">{PHONE_LABEL}</span></a>
          <a href={`mailto:${HELP_EMAIL}`} className={item}><Mail className="size-5 text-primary" /> <span className="text-lg break-all">{HELP_EMAIL}</span></a>
        </div>
      </div>
    </div>
  );
}
