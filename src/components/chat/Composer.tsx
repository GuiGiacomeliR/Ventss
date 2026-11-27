import { ArrowUp, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { storedSettings } from "@/lib/settings";

type Props = {
  onSend: (text: string) => void;
  onStop: () => void;
  busy: boolean;
  autoFocus?: boolean;
  placeholder?: string;
};

export function Composer({ onSend, onStop, busy, autoFocus, placeholder }: Props) {
  const [value, setValue] = useState("");
  const { t } = useI18n();
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = Math.min(el.scrollHeight, 220) + "px";
  }, [value]);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  const submit = () => {
    const text = value.trim();
    if (!text || busy) return;
    onSend(text);
    setValue("");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex items-end gap-2 rounded-3xl bg-composer p-2 pl-5 shadow-composer transition-shadow focus-within:ring-2 focus-within:ring-ring"
    >
      <textarea
        ref={ref}
        rows={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          // With "Enter envia" off, Enter makes a new line and only the button sends.
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && storedSettings().enterToSend) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={placeholder ?? t("composerPlaceholder")}
        aria-label={t("message")}
        className="max-h-56 flex-1 resize-none bg-transparent py-2.5 text-[0.975rem] leading-6 text-foreground placeholder:text-muted-foreground focus:outline-none"
      />
      {busy ? (
        <button
          type="button"
          onClick={onStop}
          aria-label={t("stop")}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-background transition-transform hover:scale-105"
        >
          <Square className="size-3.5 fill-current" />
        </button>
      ) : (
        <button
          type="submit"
          aria-label={t("send")}
          disabled={!value.trim()}
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-full transition-all",
            value.trim()
              ? "bg-ember text-primary-foreground shadow-ember hover:scale-105"
              : "bg-muted text-muted-foreground",
          )}
        >
          <ArrowUp className="size-5" strokeWidth={2.4} />
        </button>
      )}
    </form>
  );
}
