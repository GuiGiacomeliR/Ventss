import { cn } from "@/lib/utils";

/** Rant's glasses logo ("o-o"); its colors follow the app color the person picked. */
export function Logo({ className, label }: { className?: string; label?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("grid shrink-0 place-items-center overflow-hidden bg-logo text-logo-foreground", className)}
    >
      <svg viewBox="0 0 100 100" className="size-full" fill="none" stroke="currentColor" strokeWidth={4.4}>
        <circle cx="29.3" cy="49.5" r="13.6" />
        <circle cx="70.7" cy="49.5" r="13.6" />
        <path d="M43 48.8h14" />
      </svg>
    </span>
  );
}
