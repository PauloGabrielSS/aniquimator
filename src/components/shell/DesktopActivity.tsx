import * as React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { desktop } from "@/lib/desktop";
import { useDesktopState } from "@/lib/useDesktopState";
import { api } from "@/local-db/session";
import { API_URL, CLOUD } from "@/local-db/config";
import { tabFromPath, useCharTabs } from "@/libs/charTabs";
import { chatLastRead, useFeed, useGroups } from "@/local-db/groups";
import { battleKey, useBattle, useLiveBattles } from "@/local-db/battles";
import { useChatDock } from "@/local-db/chatDock";
import { memberStatus } from "@/local-db/presence";
import { osBadge } from "@/lib/desktopNotify";
import { auth } from "@/firebase";
import { useAuthState } from "@local-db/hooks-auth";
import { activityFor } from "@/libs/desktopActivity";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

/**
 * Endereço público da foto do personagem, porque o Discord não aceita imagem
 * embutida. Sem conta a foto só existe neste aparelho, então não há endereço.
 */
function usePhotoUrl(id: string, img: string) {
  const [found, setFound] = React.useState({ key: "", url: "" });
  const direct = /^https:\/\//.test(img);
  const key = id && img && !direct ? `${id}:${img}` : "";
  React.useEffect(() => {
    if (!key || !CLOUD) return undefined;
    let alive = true;
    // Espera o salvamento automático, para não pegar a foto anterior.
    const timer = setTimeout(() => {
      api("GET", `/api/photo/${encodeURIComponent(id)}`).then(
        ({ url }: { url: string | null }) => alive && setFound({ key, url: url?.startsWith("/") ? API_URL + url : url || "" }),
        () => {} // sem resposta: fica só a logo
      );
    }, 2500);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [key, id]);
  if (direct) return id ? img : "";
  return key && found.key === key ? found.url : "";
}

/** Contador de conversas não lidas no ícone da barra de tarefas (as mesmas do sino). */
function UnreadBadge() {
  const [user] = useAuthState(auth) as [{ uid: string } | null, boolean];
  const { groups } = useGroups() as { groups: { id: string }[] };
  useChatDock(); // abrir uma conversa marca como lida
  const threads = (useFeed() as any).threads as { groupId: string; peer: string | null; lastId: number; lastFrom: string }[];
  const count = user ? threads.filter((t) => groups.some((g) => g.id === t.groupId) && t.lastFrom !== user.uid && t.lastId > chatLastRead(t.groupId, t.peer)).length : 0;
  React.useEffect(() => osBadge(count), [count]);
  React.useEffect(() => () => osBadge(0), []);
  return null;
}

/** Mesa em foco: a página dela, o combate dela ou o combate que o mestre conduz. */
function useTableHere(pathname: string, groups: any[]) {
  const battles = useLiveBattles() as { groupId: string; encounterId?: string; own?: boolean }[];
  const battleEid = pathname.match(/^\/battle\/[^/?#]+\/([^/?#]+)/)?.[1];
  const battleGid = pathname.match(/^\/battle\/([^/?#]+)/)?.[1];
  const groupGid = pathname.match(/^\/groups\/([^/?#]+)/)?.[1];
  const enc = pathname.match(/^\/combat-sim\/([^/?#]+)/)?.[1];
  const conducting = enc ? battles.find((b) => b.own && b.encounterId === decodeURIComponent(enc))?.groupId : undefined;
  const inBattle = battleGid ? decodeURIComponent(battleGid) : conducting;
  const gid = inBattle || (groupGid ? decodeURIComponent(groupGid) : undefined);
  const { battle } = useBattle(inBattle ? battleKey(inBattle, battleGid ? battleEid && decodeURIComponent(battleEid) : decodeURIComponent(enc || "")) : null) as { battle: { round?: number } | null };
  return { group: gid ? groups.find((g) => g.id === gid) : undefined, round: inBattle ? battle?.round : undefined };
}

/** Dentro do app: conta ao Discord onde a pessoa está e avisa da atualização pronta. */
export default function DesktopActivity() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // Clique num aviso do Windows ou "Abrir no app" da mini-janela.
  React.useEffect(() => desktop?.onNavigate?.((route) => navigate(route)), [navigate]);
  const tabs = useCharTabs() as { key: string; name?: string; img?: string }[];
  const [state] = useDesktopState();
  const [hidden, setHidden] = React.useState(false);
  const showName = state?.settings.discordName ?? false;
  const tab = tabFromPath(pathname);
  const current = tab ? tabs.find((t) => t.key === tab.key) : undefined;
  const name = current?.name || "";
  // Personagens e mesas: a foto de um NPC pode ser surpresa do mestre.
  const withPhoto = !!state?.settings.discord && showName && tab?.type === "pc";
  const photo = usePhotoUrl(withPhoto ? tab.id : "", (withPhoto && current?.img) || "");
  // A mesa já tem endereço público. O banner serve se não houver imagem de perfil.
  const { groups } = useGroups() as { groups: { id: string; avatar?: string; image?: string; isOwner?: boolean; inviteCode?: string | null; joinMode?: string; members?: any[] }[] };
  const here = useTableHere(pathname, groups);
  const table = state?.settings.discord && showName && tab?.type === "group" ? groups.find((g) => g.id === tab.id) : undefined;
  const face = table?.avatar || table?.image || "";
  const image = photo || (/^https:\/\//.test(face) ? face : "");
  const { details, state: base } = activityFor(pathname, showName ? name : "");
  const line = here.round ? `Rodada ${here.round} · ${base}` : base;
  // Tempo contado desde que entrou nesta mesa (página, combate ou condução do combate).
  const gid = here.group?.id || "";
  const since = React.useMemo(() => (gid ? Date.now() : 0), [gid]);
  const members = here.group?.members || [];
  const online = members.filter((m) => memberStatus(m, null) !== "offline").length;
  const party: [number, number] | undefined = gid && members.length > 1 ? [Math.max(1, online), members.length] : undefined;
  // Convite só de quem mestra e com a mesa pedindo senha ou autorização: o link sozinho não deixa entrar.
  const g = here.group;
  const invite = g?.isOwner && g.inviteCode && (g.joinMode === "approval" || g.joinMode === "password") ? `${window.location.origin}/#/join/${g.inviteCode}` : "";
  const partyKey = party?.join("/") || "";
  React.useEffect(() => {
    if (state) desktop?.setActivity({ details, state: line, image, imageText: image ? name : "", since: since || undefined, party, partyId: gid || undefined, invite: invite || undefined });
  }, [!state, details, line, image, name, since, partyKey, gid, invite]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state?.update.status !== "ready" || hidden) return <UnreadBadge />;
  return (
    <>
    <UnreadBadge />
    <div data-slot="desktop-update" role="status" className="tw aq-side-status fixed right-4 top-[4.25rem] z-[1200] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border bg-popover p-3 pl-4 text-sm text-popover-foreground shadow-[0_12px_40px_-12px_rgb(0_0_0/0.35)]">
      <p className="m-0">
        <b className="block">Versão {state.update.version} pronta</b>
        <span className="text-muted-foreground">Ela entra quando você fechar o app.</span>
      </p>
      <Button size="sm" onClick={() => desktop?.installUpdate()}>Reiniciar agora</Button>
      <Button size="icon-sm" variant="ghost" aria-label="Fechar aviso" onClick={() => setHidden(true)}><X /></Button>
    </div>
    </>
  );
}
