import * as React from "react";
import { ArrowLeft, LoaderCircle, MessagesSquare, SendHorizontal, Trash2, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { initials } from "@/components/shell/AccountMenu";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { STATUS_DOT, STATUS_LABEL } from "@local-db/presence";
import { chatKey, openChatWindow, setChatFocus } from "@local-db/chatDock";
import {
  chatAllowed,
  chatLastRead,
  chatSummary,
  deleteChat,
  listChat,
  markChatRead,
  sendChat,
} from "@local-db/groups";

export type Member = { uid: string; name: string; picture?: string | null; role?: string; lastSeen?: number | null };
type Message = { id: number; from: string; to: string | null; text: string; at: number };
type Thread = { peer: string | null; lastId: number; lastFrom: string; lastText: string; lastAt: number };

const PAGE = 60;
const visible = () => typeof document === "undefined" || document.visibilityState === "visible";

/** Última mensagem de cada conversa + quantas estão sem ler (atualiza sozinho). */
export function useChatSummary(groupId: string, me?: string, ms = 30000) {
  const [threads, setThreads] = React.useState<Thread[]>([]);
  const [, force] = React.useState(0);
  const refresh = React.useCallback(() => {
    if (!groupId || !me) return;
    chatSummary(groupId)
      .then(setThreads)
      .catch(() => {});
  }, [groupId, me]);
  React.useEffect(() => {
    refresh();
    const t = window.setInterval(() => visible() && refresh(), ms);
    return () => window.clearInterval(t);
  }, [refresh, ms]);
  const isUnread = React.useCallback(
    (t: Thread) => t.lastFrom !== me && t.lastId > chatLastRead(groupId, t.peer),
    [groupId, me]
  );
  const unread = threads.filter(isUnread);
  const rerender = React.useCallback(() => force((n) => n + 1), []);
  return { threads, unread, isUnread, refresh, rerender };
}

const timeOf = (at: number) => new Date(at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const dayOf = (at: number) => {
  const d = new Date(at);
  const today = new Date();
  const yest = new Date(Date.now() - 86400000);
  if (d.toDateString() === today.toDateString()) return "Hoje";
  if (d.toDateString() === yest.toDateString()) return "Ontem";
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });
};

function MemberAvatar({ m, className }: { m?: Member; className?: string }) {
  return (
    <Avatar className={cn("size-8", className)}>
      {m?.picture && <AvatarImage src={m.picture} alt="" />}
      <AvatarFallback className="text-[0.6875rem] font-semibold">{initials(m?.name)}</AvatarFallback>
    </Avatar>
  );
}

export default function GroupChat({
  group,
  me,
  summary,
  initialPeer = null,
  statusOf,
}: {
  statusOf: (uid?: string) => string;
  group: { id: string; ownerUid: string; isOwner: boolean; members: Member[] };
  me: string;
  summary: ReturnType<typeof useChatSummary>;
  initialPeer?: string | null;
}) {
  const ok = (p: string | null) => chatAllowed(group, p);
  const [wanted, setPeer] = React.useState<string | null>(initialPeer);
  // Conversa desligada pelo mestre: cai na primeira permitida.
  const peer = ok(wanted) ? wanted : ok(null) ? null : group.ownerUid;
  const [mobileOpen, setMobileOpen] = React.useState(!!initialPeer);
  React.useEffect(() => {
    if (initialPeer !== undefined) {
      setPeer(initialPeer);
      if (initialPeer && chatAllowed(group, initialPeer)) {
        setMobileOpen(true);
        openChatWindow(group.id, initialPeer);
      }
    }
  }, [initialPeer, group.id]);

  const others = group.members.filter((m) => m.uid !== me && ok(m.uid));
  const byUid = React.useMemo(() => Object.fromEntries(group.members.map((m) => [m.uid, m])), [group.members]);
  const threadOf = (p: string | null) => summary.threads.find((t) => (t.peer || null) === p);

  const open = (p: string | null) => {
    setPeer(p);
    setMobileOpen(true);
    openChatWindow(group.id, p); // também vira mini chat, que segue nas outras páginas
  };

  // Enquanto esta conversa está na tela cheia, o mini chat dela fica escondido.
  React.useEffect(() => {
    setChatFocus(chatKey(group.id, peer));
    return () => setChatFocus(null);
  }, [group.id, peer]);

  const ThreadButton = ({ p, title, icon, status }: { p: string | null; title: string; icon: React.ReactNode; status?: string }) => {
    const t = threadOf(p);
    const unread = t && summary.isUnread(t);
    const active = peer === p;
    return (
      <button
        type="button"
        onClick={() => open(p)}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
          active ? "bg-accent text-accent-foreground" : "hover:bg-muted/60"
        )}
      >
        <span className="relative shrink-0">
          {icon}
          {status && (
            <span
              className={cn("absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-card", (STATUS_DOT as any)[status])}
              title={(STATUS_LABEL as any)[status]}
            />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-sm", unread ? "font-semibold" : "font-medium")}>{title}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {t ? `${t.lastFrom === me ? "Você: " : p ? "" : `${byUid[t.lastFrom]?.name?.split(" ")[0] || "Alguém"}: `}${t.lastText}` : "Sem mensagens"}
          </span>
        </span>
        {unread && <span className="size-2.5 shrink-0 rounded-full bg-primary" aria-label="Não lida" />}
      </button>
    );
  };

  return (
    <div className="grid h-[min(72vh,680px)] overflow-hidden rounded-2xl border bg-card md:grid-cols-[240px_1fr]">
      <aside className={cn("flex min-h-0 flex-col border-r", mobileOpen && "hidden md:flex")}>
        <div className="border-b px-3 py-2.5 text-xs font-semibold text-muted-foreground">CONVERSAS</div>
        <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-1.5">
          {ok(null) && <ThreadButton
            p={null}
            title="Mesa (todos)"
            icon={
              <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary">
                <Users className="size-4" />
              </span>
            }
          />}
          {others.length > 0 && <div className="px-2.5 pb-1 pt-3 text-[0.6875rem] font-semibold text-muted-foreground">PARTICULAR</div>}
          {others.map((m) => (
            <ThreadButton
              key={m.uid}
              p={m.uid}
              title={m.name + (m.uid === group.ownerUid ? " · mestre" : "")}
              icon={<MemberAvatar m={m} />}
              status={statusOf(m.uid)}
            />
          ))}
        </div>
      </aside>
      <Conversation
        key={peer || "mesa"}
        group={group}
        me={me}
        peer={peer}
        byUid={byUid}
        onBack={() => setMobileOpen(false)}
        statusOf={statusOf}
        onActivity={summary.refresh}
        onRead={summary.rerender}
        className={cn(!mobileOpen && "hidden md:flex")}
      />
    </div>
  );
}

export function Conversation({
  group,
  me,
  peer,
  byUid,
  onBack,
  onActivity,
  onRead,
  className,
  statusOf,
  compact = false,
  hidden = false,
  onNew,
}: {
  statusOf: (uid?: string) => string;
  /** Mini chat: sem cabeçalho próprio e mais enxuto. */
  compact?: boolean;
  /** Minimizado: continua buscando mensagens, mas não marca como lidas. */
  hidden?: boolean;
  /** Chegou mensagem de outra pessoa. */
  onNew?: (m: Message) => void;
  group: { id: string; ownerUid: string; isOwner: boolean };
  me: string;
  peer: string | null;
  byUid: Record<string, Member>;
  onBack: () => void;
  onActivity: () => void;
  onRead: () => void;
  className?: string;
}) {
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [hasOlder, setHasOlder] = React.useState(false);
  const [text, setText] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const scroller = React.useRef<HTMLDivElement | null>(null);
  const stick = React.useRef(true);
  const lastId = messages.length ? messages[messages.length - 1].id : 0;
  const onNewRef = React.useRef(onNew);
  onNewRef.current = onNew;
  const other = peer ? byUid[peer] : null;

  const toBottom = () => requestAnimationFrame(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  });

  // Primeira carga.
  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    listChat(group.id, peer)
      .then((list: Message[]) => {
        if (!alive) return;
        setMessages(list);
        setHasOlder(list.length >= PAGE);
        stick.current = true;
        toBottom();
      })
      .catch((e: Error) => toast.error(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [group.id, peer]);

  // Mensagens novas a cada 3 s (só com a aba visível).
  React.useEffect(() => {
    if (loading) return;
    const t = window.setInterval(() => {
      if (!visible()) return;
      listChat(group.id, peer, { after: lastId })
        .then((list: Message[]) => {
          if (!list.length) return;
          setMessages((cur) => {
            const seen = new Set(cur.map((m) => m.id));
            return [...cur, ...list.filter((m) => !seen.has(m.id))];
          });
          if (stick.current) toBottom();
          const fromOthers = list.filter((m) => m.from !== me);
          if (fromOthers.length) onNewRef.current?.(fromOthers[fromOthers.length - 1]);
          onActivity();
        })
        .catch(() => {});
    }, 3000);
    return () => window.clearInterval(t);
  }, [group.id, peer, lastId, loading, onActivity]);

  // Tudo que aparece na tela conta como lido.
  React.useEffect(() => {
    if (lastId && !hidden) {
      markChatRead(group.id, peer, lastId);
      onRead();
    }
  }, [group.id, peer, lastId, onRead, hidden]);
  React.useEffect(() => {
    if (!hidden) toBottom();
  }, [hidden]);

  const loadOlder = async () => {
    const first = messages[0]?.id;
    if (!first) return;
    const el = scroller.current;
    const prevHeight = el?.scrollHeight || 0;
    try {
      const list: Message[] = await listChat(group.id, peer, { before: first });
      setHasOlder(list.length >= PAGE);
      setMessages((cur) => [...list, ...cur]);
      requestAnimationFrame(() => {
        if (el) el.scrollTop = el.scrollHeight - prevHeight;
      });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    try {
      const msg: Message = await sendChat(group.id, value, peer);
      setMessages((cur) => (cur.some((m) => m.id === msg.id) ? cur : [...cur, msg]));
      setText("");
      stick.current = true;
      toBottom();
      onActivity();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const remove = async (m: Message) => {
    try {
      await deleteChat(group.id, m.id);
      setMessages((cur) => cur.filter((x) => x.id !== m.id));
      onActivity();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <section className={cn("flex min-h-0 flex-col", className)}>
      <header className={cn("flex items-center gap-2.5 border-b px-3 py-2.5", compact && "hidden")}>
        <Button variant="ghost" size="icon-sm" className="md:hidden" onClick={onBack} aria-label="Voltar às conversas">
          <ArrowLeft />
        </Button>
        {other ? (
          <MemberAvatar m={other} />
        ) : (
          <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary">
            <Users className="size-4" />
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{other ? other.name : "Mesa"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {other ? `${(STATUS_LABEL as any)[statusOf(other.uid)]} · só vocês dois veem` : "Todos da mesa veem"}
          </p>
        </div>
      </header>

      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className={cn("min-h-0 flex-1 space-y-1 overflow-y-auto", compact ? "px-2.5 py-2" : "px-3 py-3")}
      >
        {loading ? (
          <div className="grid h-full place-items-center text-muted-foreground">
            <LoaderCircle className="size-5 animate-spin" />
          </div>
        ) : !messages.length ? (
          <div className="grid h-full place-items-center text-center text-sm text-muted-foreground">
            <div>
              <MessagesSquare className="mx-auto mb-2 size-8 opacity-50" />
              {other ? `Comece uma conversa com ${other.name.split(" ")[0]}.` : "Ninguém falou na mesa ainda."}
            </div>
          </div>
        ) : (
          <>
            {hasOlder && (
              <div className="pb-2 text-center">
                <Button variant="ghost" size="sm" onClick={loadOlder}>
                  Carregar anteriores
                </Button>
              </div>
            )}
            {messages.map((m, i) => {
              const prev = messages[i - 1];
              const mine = m.from === me;
              const newDay = !prev || dayOf(prev.at) !== dayOf(m.at);
              const grouped = !newDay && prev && prev.from === m.from && m.at - prev.at < 5 * 60 * 1000;
              const author = byUid[m.from];
              const canDelete = mine || (group.isOwner && !peer);
              return (
                <React.Fragment key={m.id}>
                  {newDay && (
                    <div className="py-2 text-center text-[0.6875rem] font-medium text-muted-foreground">{dayOf(m.at)}</div>
                  )}
                  <div className={cn("group flex items-end gap-2", mine && "flex-row-reverse", !grouped && "pt-2")}>
                    {!mine && !peer ? (
                      grouped ? <span className="w-7 shrink-0" /> : <MemberAvatar m={author} className="size-7" />
                    ) : null}
                    <div className={cn("flex max-w-[78%] flex-col", mine ? "items-end" : "items-start")}>
                      {!mine && !peer && !grouped && (
                        <span className="mb-0.5 px-1 text-[0.6875rem] font-medium text-muted-foreground">
                          {author?.name || "Ex-membro"}
                          {m.from === group.ownerUid && " · mestre"}
                        </span>
                      )}
                      <div
                        className={cn(
                          "whitespace-pre-wrap break-words rounded-2xl px-3 py-1.5 text-sm",
                          mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted"
                        )}
                      >
                        {m.text}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 pb-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                      <span className="text-[0.625rem] tabular-nums text-muted-foreground">{timeOf(m.at)}</span>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => remove(m)}
                          className="rounded p-0.5 text-muted-foreground hover:text-destructive"
                          aria-label="Apagar mensagem"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </>
        )}
      </div>

      <form onSubmit={submit} className={cn("flex items-end gap-2 border-t", compact ? "p-2" : "p-2.5")}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 1000))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          rows={1}
          placeholder={other ? `Mensagem para ${other.name.split(" ")[0]}…` : "Mensagem para a mesa…"}
          className="max-h-32 min-h-9 flex-1 resize-none rounded-xl border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{ fieldSizing: "content" } as React.CSSProperties}
        />
        <Button type="submit" size="icon" disabled={!text.trim() || sending} aria-label="Enviar">
          {sending ? <LoaderCircle className="animate-spin" /> : <SendHorizontal />}
        </Button>
      </form>
    </section>
  );
}
