import { Archive, MessageSquare, PanelLeftClose, SquarePen, Trash2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import type { Conversation } from "@/lib/chat-data";
import { useI18n, type TKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Props = {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onArchive: (id: string) => void;
  onClose: () => void;
  open: boolean;
};

function groupKey(ts: string): TKey {
  const day = 86_400_000;
  const diff = Date.now() - new Date(ts).getTime();
  if (diff < day) return "today";
  if (diff < 2 * day) return "yesterday";
  if (diff < 7 * day) return "last7";
  return "older";
}

export function ChatSidebar({ conversations, activeId, onSelect, onNew, onDelete, onArchive, onClose, open }: Props) {
  const { t } = useI18n();
  const groups: { key: TKey; items: Conversation[] }[] = [];
  for (const c of conversations) {
    const key = groupKey(c.updated_at);
    const g = groups.find((x) => x.key === key);
    if (g) g.items.push(c);
    else groups.push({ key, items: [c] });
  }

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-300 md:static md:z-auto",
        open ? "translate-x-0" : "-translate-x-full md:hidden",
      )}
    >
      <div className="flex items-center justify-between px-3 pt-3 pb-2">
        <div className="flex items-center gap-2 px-1">
          <Logo label="Ventss" className="size-8 rounded-lg" />
          <span className="font-display text-lg font-semibold tracking-tight">Ventss</span>
        </div>
        <button onClick={onClose} aria-label={t("closeSidebar")} className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
          <PanelLeftClose className="size-5" />
        </button>
      </div>

      <div className="px-3 pb-3">
        <button onClick={onNew} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-sidebar-accent">
          <SquarePen className="size-4 text-primary" />
          {t("newChat")}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {conversations.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">{t("emptySidebar")}</p>}
        {groups.map((g) => (
          <div key={g.key} className="mb-4">
            <p className="px-3 pb-1.5 text-xs font-medium text-muted-foreground">{t(g.key)}</p>
            <ul className="space-y-0.5">
              {g.items.map((c) => (
                <li key={c.id} className="group relative">
                  <button
                    onClick={() => onSelect(c.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 pr-16 text-left text-sm transition-colors",
                      c.id === activeId ? "bg-sidebar-accent text-sidebar-accent-foreground" : "hover:bg-sidebar-accent/60",
                    )}
                  >
                    <MessageSquare className="size-3.5 shrink-0 opacity-50" />
                    <span className="truncate">{c.title}</span>
                  </button>
                  <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      onClick={() => onArchive(c.id)}
                      aria-label={t("archive")}
                      title={t("archive")}
                      className="rounded-md p-1.5 text-muted-foreground hover:text-primary"
                    >
                      <Archive className="size-3.5" />
                    </button>
                    <button
                      onClick={() => onDelete(c.id)}
                      aria-label={t("moveToHide")}
                      title={t("moveToHide")}
                      className="rounded-md p-1.5 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border px-4 py-3 text-xs text-muted-foreground">{t("sidebarFooter")}</div>
    </aside>
  );
}
