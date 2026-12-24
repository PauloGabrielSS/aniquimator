import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronUp, Maximize2, Users, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { auth } from "@/firebase";
import { useAuthState } from "@local-db/hooks-auth";
import { GROUPS_AVAILABLE, chatAllowed, useGroups } from "@local-db/groups";
import { closeChatWindow, toggleChatWindow, useChatDock } from "@local-db/chatDock";
import { memberStatus, STATUS_DOT, STATUS_LABEL } from "@local-db/presence";
import { Conversation, type Member } from "@/routes/groups/GroupChat";
import { initials } from "./AccountMenu";

/** Largura do canto esquerdo usada pelo player do Spotify, pelo botão do Discord aberto e pelo do teste em grupo. */
const LEFT_CORNER = 340;

/** Mini chats flutuantes no rodapé do site (todas as páginas). */
export default function ChatDock() {
  const [user] = useAuthState(auth) as [{ uid: string } | null, boolean];
  const { windows, focus } = useChatDock();
  const { groups } = useGroups();
  const dockRef = React.useRef<HTMLDivElement | null>(null);

  // Altura ocupada pelos mini chats: a barra de rolagem e outros avisos sobem acima dela.
  // Os botões do canto esquerdo usam a segunda medida: só sobem se os chats chegarem até lá.
  React.useLayoutEffect(() => {
    const set = (h: number, left: number) => {
      document.documentElement.style.setProperty("--aniq-dock-h", `${h}px`);
      document.documentElement.style.setProperty("--aniq-dock-left-h", `${left}px`);
    };
    const el = dockRef.current;
    if (!el) {
      set(0, 0);
      return undefined;
    }
    const update = () => {
      const r = el.getBoundingClientRect();
      const h = Math.round(r.height);
      set(h, r.left < LEFT_CORNER ? h : 0);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
      set(0, 0);
    };
  });

  if (!GROUPS_AVAILABLE || !user || !windows.length) return null;

  const shown = windows.filter((w) => w.key !== focus && groups.some((g: any) => g.id === w.groupId && chatAllowed(g, w.peer)));
  if (!shown.length) return null;

  return (
    <div
      ref={dockRef}
      className="tw pointer-events-none fixed bottom-0 right-2 z-[1140] flex max-w-[calc(100vw-1rem)] flex-row-reverse items-end gap-2 sm:right-4"
    >
      {shown.map((w, i) => (
        <ChatWindow
          key={w.key}
          win={w}
          me={user.uid}
          group={groups.find((g: any) => g.id === w.groupId)}
          // No celular, só o mais recente aparece aberto; os outros ficam como abas.
          className={i < shown.length - 1 ? "max-sm:hidden" : undefined}
        />
      ))}
    </div>
  );
}

function ChatWindow({
  win,
  me,
  group,
  className,
}: {
  win: { key: string; groupId: string; peer: string | null; min: boolean };
  me: string;
  group: any;
  className?: string;
}) {
  const navigate = useNavigate();
  const [unread, setUnread] = React.useState(0);
  React.useEffect(() => {
    if (!win.min) setUnread(0);
  }, [win.min]);

  const members: Member[] = group.members || [];
  const byUid = React.useMemo(() => Object.fromEntries(members.map((m) => [m.uid, m])), [members]);
  const other = win.peer ? byUid[win.peer] : null;
  const statusOf = React.useCallback((uid?: string) => (uid === me ? "online" : memberStatus(byUid[uid || ""])), [byUid, me]);
  const status = other ? statusOf(other.uid) : null;
  const noop = React.useCallback(() => {}, []);

  // A pessoa saiu do grupo: fecha sozinho.
  React.useEffect(() => {
    if (win.peer && !other) closeChatWindow(win.key);
  }, [win.peer, other, win.key]);
  if (win.peer && !other) return null;

  const title = other ? other.name : `Mesa · ${group.name}`;

  return (
    <section
      className={cn(
        "pointer-events-auto flex w-[300px] max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-t-2xl border border-b-0 bg-card text-card-foreground shadow-[0_-8px_32px_-12px_rgb(0_0_0/0.35)]",
        win.min ? "h-11" : "h-[420px] max-h-[70vh]",
        className
      )}
      aria-label={`Conversa: ${title}`}
    >
      <header
        className={cn(
          "flex h-11 shrink-0 cursor-pointer select-none items-center gap-2 px-2.5",
          !win.min && "border-b",
          unread > 0 && win.min && "bg-primary/10"
        )}
        onClick={() => toggleChatWindow(win.key)}
      >
        <span className="relative shrink-0">
          {other ? (
            <Avatar className="size-7">
              {other.picture && <AvatarImage src={other.picture} alt="" />}
              <AvatarFallback className="text-[0.625rem] font-semibold">{initials(other.name)}</AvatarFallback>
            </Avatar>
          ) : (
            <span className="grid size-7 place-items-center rounded-full bg-primary/10 text-primary">
              <Users className="size-3.5" />
            </span>
          )}
          {status && (
            <span className={cn("absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-card", (STATUS_DOT as any)[status])} />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold leading-tight">{title}</span>
          <span className="block truncate text-[0.6875rem] leading-tight text-muted-foreground">
            {other ? `${(STATUS_LABEL as any)[status || "offline"]} · ${group.name}` : "Todos da mesa"}
          </span>
        </span>
        {unread > 0 && win.min && (
          <span className="grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.6875rem] font-bold leading-5 text-primary-foreground">
            {unread}
          </span>
        )}
        <button
          type="button"
          className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/groups/${group.id}?aba=chat`);
          }}
          aria-label="Abrir na mesa"
          title="Abrir na mesa"
        >
          <Maximize2 className="size-3.5" />
        </button>
        <button
          type="button"
          className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={(e) => {
            e.stopPropagation();
            toggleChatWindow(win.key);
          }}
          aria-label={win.min ? "Mostrar conversa" : "Ocultar conversa"}
          title={win.min ? "Mostrar" : "Ocultar"}
        >
          {win.min ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
        </button>
        <button
          type="button"
          className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={(e) => {
            e.stopPropagation();
            closeChatWindow(win.key);
          }}
          aria-label="Fechar conversa"
          title="Fechar"
        >
          <X className="size-4" />
        </button>
      </header>
      {/* Minimizado continua montado (escondido) para avisar mensagens novas. */}
      <Conversation
        group={{ id: group.id, ownerUid: group.ownerUid, isOwner: group.isOwner }}
        me={me}
        peer={win.peer}
        byUid={byUid}
        onBack={noop}
        onActivity={noop}
        onRead={noop}
        statusOf={statusOf}
        compact
        hidden={win.min}
        onNew={() => win.min && setUnread((n) => n + 1)}
        className={cn("flex min-h-0 flex-1", win.min && "hidden")}
      />
    </section>
  );
}
