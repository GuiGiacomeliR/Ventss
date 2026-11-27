import { Check, Copy } from "lucide-react";
import { Logo } from "@/components/Logo";
import psi from "@/assets/simbolo-psicologia.png.asset.json";
import { Fragment, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatMessage } from "@/lib/chat-data";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// The assistant writes this marker when asked about the symbol of psychology.
const PSI_MARKER = /\[\[SIMBOLO_PSI\]\]/g;

export function MessageView({ message, streaming, avatar }: { message: ChatMessage; streaming: boolean; avatar?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const { t } = useI18n();

  if (message.role === "user") {
    return (
      <div className="flex justify-end animate-rise">
        <div className="max-w-[85%] rounded-3xl bg-bubble px-5 py-3 text-[0.975rem] leading-7 whitespace-pre-wrap text-bubble-foreground">
          {message.content}
        </div>
      </div>
    );
  }

  const thinking = streaming && !message.content;
  const parts = message.content.split(PSI_MARKER);

  return (
    <div className="group flex gap-4 animate-rise">
      {avatar ?? <Logo className="mt-1 size-8 rounded-full" />}
      <div className="min-w-0 flex-1 pt-0.5">
        {thinking ? (
          <div className="flex h-8 items-center gap-1.5" aria-label={t("thinking")}>
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-2 rounded-full bg-primary animate-ember" style={{ animationDelay: `${i * 0.18}s` }} />
            ))}
          </div>
        ) : (
          <div className={cn("prose-brasa", message.error && "text-destructive")}>
            {parts.map((p, i) => (
              <Fragment key={i}>
                {p.trim() && <ReactMarkdown remarkPlugins={[remarkGfm]}>{p}</ReactMarkdown>}
                {i < parts.length - 1 && (
                  <img src={psi.url} alt={t("psiAlt")} width={160} height={160} className="my-4 size-40 rounded-2xl shadow-ember" />
                )}
              </Fragment>
            ))}
          </div>
        )}
        {!streaming && message.content && !message.error && (
          <button
            onClick={() => {
              navigator.clipboard.writeText(message.content.replace(PSI_MARKER, "Ψ"));
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            aria-label={t("copy")}
            className="mt-2 rounded-md p-1.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-muted hover:text-foreground focus:opacity-100"
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
