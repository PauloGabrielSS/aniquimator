import * as React from "react";
import { Bell, CheckCheck, Users } from "lucide-react";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/motionPref";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { auth } from "@/firebase";
import { useAuthState } from "@local-db/hooks-auth";
import { GROUPS_AVAILABLE, chatLastRead, chatSummaryAll, markChatRead, useGroups } from "@local-db/groups";
import { openChatWindow, useChatDock } from "@local-db/chatDock";
import { initials } from "./AccountMenu";

type Thread = { groupId: string; peer: string | null; lastId: number; lastFrom: string; lastText: string; lastAt: number };

const ago = (at: number) => {
  const s = Math.max(0, Math.round((Date.now() - at) / 1000));
  if (s < 60) return "agora";
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  return new Date(at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
};

/** Sino no topo: mensagens novas dos grupos; clicar abre o mini chat aqui mesmo. */
export default function NotificationBell() {
  const [user] = useAuthState(auth) as [{ uid: string } | null, boolean];
  const { groups } = useGroups();
  useChatDock(); // re-renderiza quando um mini chat abre (e marca como lido)
  const [threads, setThreads] = React.useState<Thread[]>([]);
  const [open, setOpen] = React.useState(false);
  const [, force] = React.useState(0);
  const reduce = useReducedMotion();

  const refresh = React.useCallback(() => {
    if (!user) return;
    chatSummaryAll()
      .then(setThreads)
      .catch(() => {});
  }, [user]);

  React.useEffect(() => {
    if (!GROUPS_AVAILABLE || !user) return undefined;
    refresh();
    const t = window.setInterval(() => document.visibilityState === "visible" && refresh(), 30000);
    const onVis = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh, user]);

  React.useEffect(() => {
    if (open) refresh();
  }, [open, refresh]);

  if (!GROUPS_AVAILABLE || !user) return null;

  const groupOf = (id: string) => groups.find((g: any) => g.id === id);
  const memberOf = (g: any, uid: string) => g?.members?.find((m: any) => m.uid === uid);
  const isUnread = (t: Thread) => t.lastFrom !== user.uid && t.lastId > chatLastRead(t.groupId, t.peer);
  const list = threads
    .filter((t) => groupOf(t.groupId))
    .sort((a, b) => Number(isUnread(b)) - Number(isUnread(a)) || b.lastAt - a.lastAt)
    .slice(0, 12);
  const unread = list.filter(isUnread);

  const go = (t: Thread) => {
    openChatWindow(t.groupId, t.peer);
    setOpen(false);
  };
  const readAll = () => {
    threads.forEach((t) => markChatRead(t.groupId, t.peer, t.lastId));
    force((n) => n + 1);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={unread.length ? `${unread.length} conversas com mensagens novas` : "Notificações"}>
          <motion.span
            key={unread.length}
            animate={unread.length && !reduce ? { rotate: [0, -16, 14, -10, 6, 0] } : { rotate: 0 }}
            transition={{ duration: 0.6 }}
            className="grid place-items-center"
          >
            <Bell className="size-[18px]" />
          </motion.span>
          {unread.length > 0 && (
            <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">
              {unread.length > 9 ? "9+" : unread.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="tw w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2.5">
          <p className="text-sm font-semibold">Mensagens</p>
          {unread.length > 0 && (
            <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={readAll}>
              <CheckCheck className="size-3.5" /> Marcar como lidas
            </Button>
          )}
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-1">
          {!list.length ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">Nenhuma mensagem nos seus grupos ainda.</p>
          ) : (
            list.map((t) => {
              const g: any = groupOf(t.groupId);
              const peer = t.peer ? memberOf(g, t.peer) : null;
              const author = memberOf(g, t.lastFrom);
              const fresh = isUnread(t);
              return (
                <button
                  key={`${t.groupId}:${t.peer || "mesa"}`}
                  type="button"
                  onClick={() => go(t)}
                  className={cn("flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted", fresh && "bg-primary/5")}
                >
                  {peer ? (
                    <Avatar className="size-8 shrink-0">
                      {peer.picture && <AvatarImage src={peer.picture} alt="" />}
                      <AvatarFallback className="text-[11px] font-semibold">{initials(peer.name)}</AvatarFallback>
                    </Avatar>
                  ) : (
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                      <Users className="size-4" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className={cn("truncate text-sm", fresh ? "font-semibold" : "font-medium")}>
                        {peer ? peer.name : `Mesa · ${g.name}`}
                      </span>
                      <span className="ml-auto shrink-0 text-[11px] text-muted-foreground">{ago(t.lastAt)}</span>
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {t.lastFrom === user.uid ? "Você: " : !t.peer ? `${author?.name?.split(" ")[0] || "Alguém"}: ` : ""}
                      {t.lastText}
                    </span>
                    {peer && <span className="block truncate text-[11px] text-muted-foreground/80">{g.name}</span>}
                  </span>
                  {fresh && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
