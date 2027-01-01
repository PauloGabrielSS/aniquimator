import * as React from "react";
import { appCopy } from "@/components/shell/appDialog";
import PartyChest from "./PartyChest";
import Wiki from "./Wiki";
import WorldMaps from "./WorldMaps";
import { SubBalloon, SubBubbles, isWide } from "./SubTabs";
import BondsSky from "./BondsSky";
import { openTableTv } from "@/lib/tableTv";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ChevronDown,
  Check,
  ClipboardList,
  Link2,
  SlidersHorizontal,
  Copy,
  Crown,
  EyeOff,
  BookOpenText,
  Globe2,
  Pencil,
  ScrollText,
  Settings2,
  Handshake,
  Eye,
  LogOut,
  Mail,
  MessageCircle,
  Plus,
  RefreshCw,
  Trash2,
  UserMinus,
  UserRound,
  UsersRound,
  X,
  Tv,
} from "lucide-react";
import Layout from "@/components/Layout";
import PlayerViewShell from "./PlayerViewShell";
import { PlayerView, usePlayerView, usePlayerViewData } from "@local-db/playerView";
import PageHeader, { EmptyState } from "@/components/shell/PageHeader";
import CharacterCard, { type CharacterLike } from "@/components/shell/CharacterCard";
import { initials } from "@/components/shell/AccountMenu";
import { toast } from "@/components/shell/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { firestore, auth } from "@/firebase";
import { collection, doc, query, updateDoc, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { useAuthState } from "@local-db/hooks-auth";
import {
  GROUPS_AVAILABLE,
  cancelInvite,
  deleteGroup,
  formatCode,
  inviteByEmail,
  inviteLink,
  regenerateInviteCode,
  removeMember,
  updateGroup,
  useGroup,
  transferMaster,
  removeGroupEffect,
  markMoment,
  useGroupPresence,
  removeCharacterFromGroup,
  createDiscordCode,
  chatAllowed,
  groupAllows,
  unlinkDiscordBot,
} from "@local-db/groups";
import { useOpenBattles } from "@local-db/battles";
import ImagePicker from "@/components/shell/ImagePicker";
import { useGroupTheme } from "@/ThemeContext";
import GroupFeatures from "./GroupFeatures";
import GroupLinks, { QuickLinks } from "./GroupLinks";
import GroupRules, { GroupBooks, TableRulesCard, hasTableRules } from "./GroupRules";
import { DiscordServerCard, DiscordServerForm } from "./DiscordServer";
import { D20Icon, Roll20Card, Roll20Form } from "./Roll20";
import { SpotifyCard, SpotifyForm, YoutubeCard, YoutubeForm } from "./Spotify";
import CharacterPeek from "./CharacterPeek";
import { SpotifyIcon, YoutubeIcon } from "@/components/shell/SpotifyPlayer";
import Journal from "./Journal";
import { JoinRequests, JoinSettings } from "./JoinSettings";
import GroupNpcs from "./GroupNpcs";
import OnlineAvatars from "./OnlineAvatars";
import Fold from "./Fold";
import MasterGuide from "./MasterGuide";
import { FOLD_HELP } from "@/libs/groupHelp";
import { closeCharTab, openCharTab, setCharTabSection, tabKey } from "@/libs/charTabs";
import { askMoment } from "@/components/shell/MomentAsk";
import { momentDetails } from "@/libs/momentDetails";
import { SECTIONS, TAB_LABEL, askedTab, groupTab, inBar, openSections } from "./groupTabs";
import GroupBattles from "./GroupBattles";
import { npcName } from "@/libs/groupNpcs";
import GroupClasses from "./GroupClasses";
import TableEffects from "./TableEffects";
import EndSession from "./EndSession";
import MasterTools, { SessionPrep } from "./MasterTools";
import CharacterNumbers, { PartySummary } from "./CharacterNumbers";
import TableHero from "./TableHero";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import TablePanel from "@/components/table/TablePanel";
import WatchLinkDialog from "@/components/table/WatchLinkButton";
import Shops from "@/components/table/Shop";
import NextSession from "@/components/table/NextSession";
import { SHARES_AVAILABLE } from "@local-db/shares";
import { openShops, useTable } from "@local-db/table";
import { openGroupCheck } from "@local-db/checks";
import GroupForm, { type GroupFields } from "./GroupForm";
import GroupChat, { useChatSummary } from "./GroupChat";
import { openChatWindow } from "@local-db/chatDock";
import { memberLastSeen, memberStatus, lastSeenText, STATUS_DOT, STATUS_LABEL } from "@local-db/presence";
import { useTranslate } from "@/translation/translate";
import { iconsFromPlayer, iconsFromSummary } from "@/libs/groupStatusIcons";

type Character = CharacterLike & { groups?: string[]; groupHidden?: boolean };
const NO_SHEETS: Character[] = [];

function useCopy() {
  const [copied, setCopied] = React.useState<string | null>(null);
  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      appCopy("Copie", text);
    }
  };
  return { copied, copy };
}

/** Diálogo para colocar/tirar personagens seus do grupo. */
/** Canal do Discord onde o DRolling mostra as rolagens da mesa (só o mestre configura). */
function DiscordSettings({ group }: { group: any }) {
  const [code, setCode] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [url, setUrl] = React.useState<string>(group.discordWebhook || "");
  const [showHook, setShowHook] = React.useState<boolean>(!!group.discordWebhook);
  const { copied, copy } = useCopy();
  React.useEffect(() => setUrl(group.discordWebhook || ""), [group.discordWebhook]);
  React.useEffect(() => {
    if (group.discordBot) setCode(null);
  }, [group.discordBot]);

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try {
      await fn();
      if (ok) toast.success(ok);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const command = code ? `/aniquimator vincular codigo:${code}` : "";
  const linked = group.discordBot;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <p className="flex items-center gap-2 text-sm font-medium"><DiscordIcon className="size-5" /> Rolagens no Discord (DRolling)</p>
        {group.discord && <Badge variant="secondary" className="rounded-md px-1.5 py-0 text-[0.6875rem]">Conectado</Badge>}
      </div>

      {linked ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/40 px-3 py-2.5">
          <p className="text-sm">
            As rolagens vão para <span className="font-semibold">#{linked.channelName || "canal"}</span>
            {linked.guildName && <span className="text-muted-foreground"> em {linked.guildName}</span>}
          </p>
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => run(() => unlinkDiscordBot(group.id), "Canal desvinculado")}>
            Desvincular
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Gere um código e use o comando abaixo no canal do Discord onde o bot DRolling está. As rolagens das fichas desta mesa passam a aparecer lá.
          </p>
          {code ? (
            <div className="flex flex-wrap items-center gap-2">
              <code className="rounded-lg border bg-muted px-2.5 py-1.5 font-mono text-sm">{command}</code>
              <Button type="button" variant="outline" size="sm" onClick={() => copy(command, "discord")}>
                {copied === "discord" ? "Copiado" : "Copiar comando"}
              </Button>
              <span className="text-xs text-muted-foreground">Vale por 15 minutos.</span>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => run(async () => setCode((await createDiscordCode(group.id)).code))}
            >
              Gerar código de vínculo
            </Button>
          )}
        </div>
      )}

      <button type="button" className="text-xs text-muted-foreground underline-offset-2 hover:underline" onClick={() => setShowHook((v) => !v)}>
        {showHook ? "Esconder" : "Sem o bot? Usar um webhook do canal"}
      </button>
      {showHook && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            No Discord: Configurações do canal → Integrações → Webhooks → Novo webhook → Copiar URL, e cole aqui.
          </p>
          <div className="flex gap-2">
            <Input type="password" autoComplete="off" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://discord.com/api/webhooks/…" />
            <Button
              type="button"
              disabled={busy || !url.trim() || url.trim() === group.discordWebhook}
              onClick={() => run(() => updateGroup(group.id, { discordWebhook: url.trim() }), "Webhook conectado")}
            >
              Conectar
            </Button>
            {group.discordWebhook && (
              <Button type="button" variant="ghost" disabled={busy} onClick={() => run(() => updateGroup(group.id, { discordWebhook: null }), "Webhook removido")}>
                Remover
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Oculta ou mostra o personagem para os outros jogadores (o dono ou o mestre). */
async function toggleCharacterHidden(c: Character) {
  const hide = !c.groupHidden;
  try {
    await updateDoc(doc(firestore, "player-personal", c.id), { groupHidden: hide });
    toast(hide ? `${c.name || "Personagem"} está oculto: só o dono e o mestre veem` : `${c.name || "Personagem"} aparece para a mesa`, "info");
  } catch (e) {
    toast.error((e as Error).message);
  }
}

function ShareDialog({
  open,
  onOpenChange,
  groupId,
  mine,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  groupId: string;
  mine: Character[];
}) {
  const toggle = async (c: Character) => {
    const current = Array.isArray(c.groups) ? c.groups : [];
    const inGroup = current.includes(groupId);
    const groups = inGroup ? current.filter((g) => g !== groupId) : [...current, groupId];
    try {
      await updateDoc(doc(firestore, "player-personal", c.id), { groups });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Seus personagens nesta mesa</DialogTitle>
          <DialogDescription>
            Marque quem participa desta mesa. Os outros membros veem o resumo; só você e o mestre abrem e editam a ficha. Use o olho para deixar um personagem oculto (só você e o mestre veem).
          </DialogDescription>
        </DialogHeader>
        <div className="-mx-2 max-h-[55vh] space-y-1 overflow-y-auto px-2">
          {!mine.length && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Você ainda não tem personagens. Crie um em Personagens.
            </p>
          )}
          {mine.map((c) => {
            const on = (c.groups || []).includes(groupId);
            return (
              <div key={c.id} className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => toggle(c)}
                aria-pressed={on}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                  on ? "border-primary/40 bg-accent" : "hover:bg-muted"
                )}
              >
                <Avatar className="size-9 rounded-lg">
                  {c.info?.imgurl && <AvatarImage src={c.info.imgurl} alt="" className="object-cover" />}
                  <AvatarFallback className="rounded-lg text-xs font-semibold">{initials(c.name)}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{c.name || "Sem nome"}</span>
                  <span className="block text-xs text-muted-foreground">Nível {c.lvl ?? 5}</span>
                </span>
                <span
                  className={cn(
                    "grid size-5 place-items-center rounded-md border transition-colors",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-border"
                  )}
                >
                  {on && <Check className="size-3.5" strokeWidth={3} />}
                </span>
              </button>
              {on && (
                <Button
                  type="button"
                  variant={c.groupHidden ? "secondary" : "ghost"}
                  size="icon"
                  title={c.groupHidden ? "Oculto: só você e o mestre veem. Clique para mostrar a todos." : "Visível para a mesa. Clique para ocultar (só você e o mestre)."}
                  onClick={() => toggleCharacterHidden(c)}
                >
                  {c.groupHidden ? <EyeOff /> : <Eye />}
                </Button>
              )}
              </div>
            );
          })}
        </div>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Pronto</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const SECTION_ICON: Record<string, React.ElementType> = { mesa: UsersRound, preparar: ClipboardList, mundo: Globe2, chat: MessageCircle };

// O que o mestre quer ver no pé de cada card: "stats" (Defesas, atributos, afinidades) e "more" (Traços e Laços).
const CARDS_KEY = "aniq.mesa.cards";
const cardPrefs = (): { stats: boolean; more: boolean } => {
  try {
    return { stats: true, more: false, ...JSON.parse(localStorage.getItem(CARDS_KEY) || "{}") };
  } catch {
    return { stats: true, more: false };
  }
};

/** O mestre pode abrir a página com ?ver=jogador: os mesmos componentes, com os dados que um jogador recebe. */
export default function GroupPage() {
  const { groupId = "" } = useParams();
  const [params] = useSearchParams();
  const { group } = useGroup(groupId);
  return group?.isOwner && params.get("ver") === "jogador" ? <AsPlayer group={group} /> : <GroupScreen />;
}

function AsPlayer({ group }: { group: any }) {
  const { v } = useTable(group.id) as { v: string };
  const { view, error } = usePlayerViewData(group, v);
  const navigate = useNavigate();
  if (view)
    return (
      <PlayerView.Provider value={view}>
        <GroupScreen />
      </PlayerView.Provider>
    );
  return (
    <Layout>
      {error ? (
        <EmptyState icon={Eye} title="Não foi possível ver como jogador" description={error} action={<Button variant="outline" onClick={() => navigate(`/groups/${group.id}`, { replace: true })}>Voltar a mestre</Button>} />
      ) : (
        <div className="tw space-y-4"><Skeleton className="h-16 rounded-2xl" /><Skeleton className="h-10 w-64" /><Skeleton className="h-36 rounded-2xl" /></div>
      )}
    </Layout>
  );
}

const GroupTitle = ({ group }: { group: any }) => (
  <span className="inline-flex items-center gap-3">
    {group.avatar && <img src={group.avatar} alt="" className="size-12 shrink-0 rounded-xl border object-cover" />}
    <span className="min-w-0">{group.name}</span>
  </span>
);

function GroupScreen() {
  const { t } = useTranslate();
  const { groupId = "" } = useParams();
  const navigate = useNavigate();
  const [user] = useAuthState(auth) as [{ uid: string } | null, boolean];
  const { group, loaded, error, reload } = useGroup(groupId);
  useGroupTheme(group?.theme);
  const [params, setParams] = useSearchParams();
  const view = !!usePlayerView();
  const base = "mesa"; // sem ?aba=
  const asked = askedTab(params.get("aba"));
  const setTab = React.useCallback((next: string) => setParams({ ...(view && { ver: "jogador" }), ...(next !== base && { aba: next }) } as any, { replace: true }), [setParams, view]);
  const setView = (on: boolean) => setParams({ ...(on && { ver: "jogador" }), ...(asked !== base && { aba: asked }) } as any, { replace: true });
  const exitView = () => setView(false);
  const [balloon, setBalloon] = React.useState(false); // subabas num balão, no celular
  const balloonTab = React.useRef<HTMLButtonElement>(null);
  const lastSub = React.useRef<Record<string, string>>({}); // última subaba aberta em cada seção
  const [chatPeer, setChatPeer] = React.useState<string | null>(null);
  const chatSummaryState = useChatSummary(groupId, view ? undefined : user?.uid);
  const livePresence = useGroupPresence(groupId);
  const table = useTable(groupId);
  const groupBattles = (useOpenBattles() as { groupId: string; title: string; encounterId?: string; own?: boolean }[]).filter((b) => b.groupId === groupId);
  const openChat = (peer: string | null) => {
    setChatPeer(peer);
    setTab("chat");
  };
  const { copied, copy } = useCopy();

  const groupQuery = React.useMemo(
    () => query(collection(firestore, "player-personal"), where("groups", "array-contains", groupId)),
    [groupId]
  );
  const mineQuery = React.useMemo(
    () => (user ? query(collection(firestore, "player-personal"), where("uid", "==", user.uid)) : null),
    [user]
  );
  // O mestre recebe as fichas completas; na visão de jogador, só vale o resumo do grupo.
  const [sheets = [], charsLoading] = useCollectionData(groupQuery) as [Character[] | undefined, boolean];
  const characters = view ? NO_SHEETS : sheets;
  const [mine = []] = useCollectionData(mineQuery) as [Character[] | undefined, boolean];

  const [sharing, setSharing] = React.useState(false);
  const [ending, setEnding] = React.useState(false);
  const [watching, setWatching] = React.useState(false);
  const [cards, setCardsState] = React.useState(cardPrefs);
  const setCards = (next: Partial<typeof cards>) => {
    const v = { ...cards, ...next };
    setCardsState(v);
    localStorage.setItem(CARDS_KEY, JSON.stringify(v));
  };
  const [email, setEmail] = React.useState("");
  const [inviting, setInviting] = React.useState(false);
  const [fields, setFields] = React.useState<GroupFields | null>(null);
  const [confirm, setConfirm] = React.useState<null | { title: string; text: string; action: () => Promise<void> }>(null);
  const [peek, setPeek] = React.useState<Character | null>(null);

  React.useEffect(() => {
    if (group) setFields({ name: group.name, description: group.description, theme: (group.theme as GroupFields["theme"]) || null });
  }, [group?.id, group?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  // O grupo também é uma aba do topo, e lembra a tela em que estava.
  const gone = loaded && !group && !error;
  React.useEffect(() => {
    if (view) return; // a aba continua sendo a do mestre
    if (gone) closeCharTab(tabKey("group", groupId));
    if (!group?.id) return;
    openCharTab({ type: "group", id: group.id, name: group.name, img: (group as any).avatar || group.image || "" });
    setCharTabSection(tabKey("group", group.id), asked === base ? 0 : asked);
  }, [gone, groupId, group?.id, group?.name, (group as any)?.avatar, group?.image, asked, view]);

  if (!GROUPS_AVAILABLE) return <Navigate to="/groups" replace />;

  if (!loaded) {
    return (
      <PlayerViewShell onExit={exitView}>
        <div className="tw space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-5 w-96 max-w-full" />
          <div className="aq-cards gap-4 pt-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-36 rounded-2xl" />
            ))}
          </div>
        </div>
      </PlayerViewShell>
    );
  }

  if (!group) {
    return (
      <PlayerViewShell onExit={exitView}>
        <EmptyState
          icon={UsersRound}
          title={error ? "Não foi possível carregar a mesa" : "Mesa não encontrada"}
          description={error || "Talvez você tenha saído dele, ou o mestre o excluiu."}
          action={
            <Button variant="outline" onClick={() => (error ? reload() : navigate("/groups"))}>
              {error ? "Tentar de novo" : "Ver minhas mesas"}
            </Button>
          }
        />
      </PlayerViewShell>
    );
  }

  const memberName = (uid?: string) => group.members.find((m) => m.uid === uid)?.name;
  const showPresence = groupAllows(group, "showPresence");
  const statusOf = (uid?: string) =>
    uid === user?.uid ? "online" : memberStatus(group.members.find((m: any) => m.uid === uid), (livePresence as any)?.presence);
  const seenOf = (uid?: string) => {
    if (uid === user?.uid) return "";
    return lastSeenText(memberLastSeen(group.members.find((m: any) => m.uid === uid), livePresence as any));
  };
  // Ícones de status: ficha completa (sua ou de mestre) ou o resumo da API.
  const loadedFull = new Set(characters.map((c: any) => c.id));
  const iconsOf = (c: any) => {
    const fx = ((group.effects || []) as any[]).filter((e) => e.targetId === c.id).map((e) => ({ ...e, groupId: group.id, groupName: group.name, isMaster: group.isOwner }));
    if (loadedFull.has(c.id)) return iconsFromPlayer(c, fx, t);
    const st = (livePresence as any)?.states?.[c.id];
    if (!st && (group as any).hideStatuses && !group.isOwner) return [];
    return iconsFromSummary(st, (group as any).hideStatuses && !group.isOwner ? [] : fx, t);
  };
  // PV/PM/PI do resumo, quando o mestre libera para a mesa.
  const vitalsOf = (c: any) => {
    const v = (livePresence as any)?.states?.[c.id]?.v;
    if (!v) return null;
    const bar = (x?: [number, number]) => (x ? { current: x[0], max: x[1] } : undefined);
    return { hp: bar(v.hp), mp: bar(v.mp), ip: bar(v.ip) };
  };
  const online = group.members.filter((m: any) => statusOf(m.uid) === "online");
  const away = group.members.filter((m: any) => statusOf(m.uid) === "away");
  const effects = (group.effects || []) as any[];
  const npcs = ((group as any).npcs || []) as any[];
  // Fichas completas só chegam para o dono e o mestre; o resto vem do resumo do grupo.
  const loadedIds = new Set(characters.map((c) => c.id));
  const roster = ((group as any).characters || []) as Character[];
  const allChars = [...characters, ...roster.filter((c) => !loadedIds.has(c.id))];
  const canOpen = (c: Character) => c.uid === user?.uid || group.isOwner;
  const myCount = allChars.filter((c) => c.uid === user?.uid).length;
  // Os seus personagens vêm primeiro (você está sempre online); depois os outros, por nome.
  const ownFirst = (c: Character) => (c.uid === user?.uid ? 0 : 1);
  const sorted = [...allChars].sort((a, b) => ownFirst(a) - ownFirst(b) || (a.name || "").localeCompare(b.name || "", "pt-BR"));

  // Ficha de outro jogador: abre o resumo com a playlist do personagem (a ficha é só do dono e do mestre).
  const openCharacter = (c: Character) =>
    canOpen(c) ? navigate(`/pc-gallery/${c.id}`, { state: { from: groupTab(group.id, tab) } }) : setPeek(c);

  const ask = (title: string, text: string, action: () => Promise<void>) => setConfirm({ title, text, action });
  const endForTable = async (kind: "scene" | "rest", label: string, text: string) => {
    const people = characters.map((c: any) => ({ id: c.id, name: c.name, sections: momentDetails(c, kind, { t, effects: effects.filter((e) => e.targetId === c.id) }) }));
    if (!(await askMoment({ icon: kind, title: `${label} para toda a mesa?`, text: `${text} Cada jogador confirma na própria ficha.`, confirm: label, people }))) return;
    try {
      await markMoment(group.id, kind);
      toast.success(`${label}: marcado para a mesa`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };
  const removeEffect = (e: any) =>
    ask(`Remover “${e.title}”?`, `O efeito sai ${e.npc ? "de" : "da ficha de"} ${e.targetName || "quem recebeu"} e da lista da mesa para todo mundo.`, async () => {
      await removeGroupEffect(group.id, e.id);
      toast.success("Efeito removido");
    });

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setInviting(true);
    try {
      const status = await inviteByEmail(group.id, email.trim());
      const msg = {
        added: "Pessoa adicionada à mesa",
        "already-member": "Essa pessoa já está na mesa",
        invited: "Convite guardado: entra na mesa ao fazer login com esse e-mail",
        "already-invited": "Esse e-mail já estava convidado",
      }[status as string] || "Pronto";
      toast.success(msg);
      setEmail("");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setInviting(false);
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fields) return;
    try {
      await updateGroup(group.id, fields);
      toast.success("Mesa atualizada");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const requests = ((group as any).requests || []).length;
  const journal = groupAllows(group, "journal");
  const sections = openSections((k) => {
    if (k === "roteiro" || k === "ajustes") return !!group.isOwner;
    if (k === "npcs") return group.isOwner || npcs.length > 0;
    if (k === "lojas") return group.isOwner || openShops(table).length > 0;
    if (k === "bau") return (group as any).features?.partyChest === true; // o mestre liga em Ajustes
    if (k === "wiki") return group.isOwner || (table as any).wiki?.length > 0;
    if (k === "mapas") return group.isOwner || (table as any).maps?.length > 0;
    if (k === "lacos") return allChars.some((c: any) => (Array.isArray(c.bonds) ? c.bonds : c.info?.bonds)?.length > 0); // o dono e o mestre veem os seus; a mesa, quando o mestre libera
    if (k === "classes") return group.isOwner || (group as any).classesRev > 0;
    return k !== "diario" || journal;
  });
  // Aba que não existe mais (a loja fechou, o diário foi desligado): a primeira da mesma seção.
  const home = SECTIONS.find((x) => (x.tabs as readonly string[]).includes(asked))?.id;
  const section = sections.find((x) => x.id === home) || sections[0];
  const tab = section.tabs.includes(asked) ? asked : section.tabs[0];
  lastSub.current[section.id] = tab;
  const openable = (id: string) => {
    const to = sections.find((x) => x.id === id)!;
    const last = lastSub.current[id];
    return to.tabs.includes(last) ? last : to.tabs[0];
  };
  const bar = sections.filter((x) => inBar(x.id, !!group.isOwner));
  const face = (id: string) => {
    const c = allChars.find((x: any) => x.id === id) as any;
    return { name: c?.name, img: c?.info?.imgurl };
  };
  // No celular, muitas subabas cabem num balão que sai da aba; senão, ficam à vista.
  const ballooned = bar.includes(section) && section.tabs.length > 2;
  const subs = { tabs: section.tabs, tab, count: {} as Record<string, number>, requests, onPick: setTab, label: `Páginas de ${section.label}` };
  const COUNT: Record<string, number> = subs.count = { npcs: npcs.length, lojas: table.shops.length, wiki: (table as any).wiki?.length || 0, mapas: (table as any).maps?.length || 0, membros: group.members.length };

  return (
    <PlayerViewShell onExit={exitView}>
      {group.image && (
        <div className="tw mb-4 overflow-hidden rounded-2xl border">
          <img src={group.image} alt="" className="aspect-[5/1] min-h-28 w-full object-cover" />
        </div>
      )}
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-1.5">
            {group.isOwner ? <Crown className="size-3.5" /> : <UsersRound className="size-3.5" />}
            {group.isOwner ? "Você é o mestre" : "Mesa"}
          </span>
        }
        title={<GroupTitle group={group} />}
        actions={
          <>
            {group.isOwner && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="outline" size="sm" title="TV, espectadores e a visão do jogador"><Tv /> Telas</Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="tw w-72">
                  <DropdownMenuItem onSelect={() => openTableTv(group.id)} className="min-h-11"><Tv /><span>Tela da mesa<span className="block text-xs text-muted-foreground">Para a TV ou um segundo monitor</span></span></DropdownMenuItem>
                  {SHARES_AVAILABLE && <DropdownMenuItem onSelect={() => setTimeout(() => setWatching(true), 0)} className="min-h-11"><Link2 /><span>Espectadores<span className="block text-xs text-muted-foreground">Link para assistir sem conta</span></span></DropdownMenuItem>}
                  <DropdownMenuItem onSelect={() => setView(true)} className="min-h-11"><Eye /><span>Ver como jogador<span className="block text-xs text-muted-foreground">Esta página como a mesa vê</span></span></DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button variant={section.id === "grupo" ? "secondary" : "outline"} size="sm" aria-pressed={section.id === "grupo"} onClick={() => setTab(section.id === "grupo" ? "mesa" : openable("grupo"))} title={group.isOwner ? "Membros, informações e ajustes da mesa" : "Membros e informações da mesa"}>
              <Settings2 /> {group.isOwner ? "Membros e ajustes" : "Membros"}
              {requests > 0 && <span aria-label={`${requests} querem entrar`} className="grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.625rem] font-bold leading-4 text-primary-foreground">{requests}</span>}
            </Button>
          </>
        }
        description={
          <span className="flex flex-col gap-1">
            {group.description && <span>{group.description}</span>}
            {showPresence && <span className="inline-flex flex-wrap items-center gap-1.5 text-xs">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              {online.length} de {group.members.length} online
              {away.length > 0 && <span className="text-amber-700 dark:text-amber-400">· {away.length} ausente{away.length > 1 ? "s" : ""}</span>}
              <span className="ml-1.5 inline-flex"><OnlineAvatars people={[...online, ...away.map((m: any) => ({ ...m, away: true }))]} /></span>
            </span>}
          </span>
        }
      />

      {group.isOwner && <EndSession open={ending} onClose={() => setEnding(false)} group={group} characters={characters} />}

      {group.isOwner && <WatchLinkDialog groupId={group.id} name={group.name} open={watching} onClose={() => setWatching(false)} />}

      <NextSession group={group} me={user?.uid} />

      <div className="tw flex items-center gap-2">
      {!bar.includes(section) && <Button variant="ghost" size="sm" onClick={() => setTab("mesa")}><ArrowLeft /> Voltar à mesa</Button>}
      <Tabs value={section.id} onValueChange={(id) => setTab(openable(id))} className={cn("tw min-w-0", !bar.includes(section) && "hidden")}>
        <TabsList className="max-w-full max-md:h-11!">
          {bar.map((x) => {
            const Icon = SECTION_ICON[x.id];
            const badge = x.id === "chat" ? (tab !== "chat" && chatSummaryState.unread.length) || 0 : 0;
            const here = ballooned && x.id === section.id;
            return (
              <TabsTrigger
                key={x.id}
                ref={here ? balloonTab : undefined}
                value={x.id}
                className={cn("gap-1.5", here && "max-md:min-w-0 max-md:shrink")}
                aria-controls="mesa-conteudo"
                aria-expanded={here && balloon ? true : undefined}
                onClick={() => setBalloon((was) => x.tabs.length > 2 && !isWide() && !(was && here))}
              >
                <Icon className="hidden size-3.5 sm:block" /> {x.label}
                {here && <span className="inline-flex min-w-0 items-center gap-0.5 text-primary md:hidden"><span className="truncate">· {TAB_LABEL[tab]}</span><ChevronDown className={cn("size-3.5 transition-transform duration-150", balloon && "rotate-180")} /></span>}
                {badge > 0 && <span aria-label={`${badge} não lidas`} className="grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.625rem] font-bold leading-4 text-primary-foreground">{badge}</span>}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>
      {ballooned && <SubBalloon {...subs} open={balloon} onClose={() => setBalloon(false)} anchor={balloonTab} />}
      {group.isOwner && <MasterGuide group={group} characters={allChars} tab={tab} onGo={setTab} />}
      </div>

      {/* As seções de cima controlam este bloco (aria-controls="mesa-conteudo"): o conteúdo mora aqui, não nas abas de cima. */}
      <Tabs id="mesa-conteudo" value={tab} onValueChange={setTab} className="tw">
        {section.tabs.length > 1 && (section.id !== "preparar" || group.isOwner) && (
          <SubBubbles {...subs} className={ballooned ? "max-md:hidden" : undefined} />
        )}

        <TabsContent value="chat" className="pt-4">
          {view && <EmptyState icon={MessageCircle} title="O chat fica de fora desta visão" description={groupAllows(group, "tableChat") ? `Os jogadores veem a mesma conversa da mesa que você${groupAllows(group, "privateChat") ? ", e cada um vê as próprias conversas particulares." : ", e só podem conversar em particular com você."}` : "Você desligou o chat da mesa para os jogadores. Eles ainda podem conversar com você."} />}
          {user && !view && (
            <GroupChat group={group as any} me={user.uid} summary={chatSummaryState} initialPeer={chatPeer} statusOf={showPresence ? statusOf : () => ""} />
          )}
        </TabsContent>

        {group.isOwner && (
          <TabsContent value="roteiro" className="pt-4">{tab === "roteiro" && <SessionPrep group={group} me={user?.uid} />}</TabsContent>
        )}

        <TabsContent value="combates" className="pt-4">{tab === "combates" && <GroupBattles group={group} view={view} nameOf={(id: string) => allChars.find((c: any) => c.id === id)?.name || ""} />}</TabsContent>

        <TabsContent value="info" className="pt-4">
          <GroupLinks group={group as any} />
          <DiscordServerCard group={group} />
          <Roll20Card group={group} />
          <TableRulesCard group={group} />
          {!group.isOwner && !(group as any).links?.length && !(group as any).discordServer && !(group as any).roll20 && !hasTableRules(group) && <p className="m-0 rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">O mestre ainda não pôs links, servidor do Discord, campanha do Roll20 nem regras próprias. A mesa joga com as regras dos livros.</p>}
        </TabsContent>

        <TabsContent value="lojas" className="pt-4"><Shops groupId={group.id} master={!!group.isOwner} /></TabsContent>

        <TabsContent value="bau" className="pt-4">{tab === "bau" && <PartyChest group={group} />}</TabsContent>

        <TabsContent value="wiki" className="pt-4">{tab === "wiki" && <Wiki group={group} onOpenMap={(id: string) => navigate(`${groupTab(group.id, "mapas")}&mapa=${id}`)} />}</TabsContent>

        <TabsContent value="mapas" className="pt-4">{tab === "mapas" && <WorldMaps group={group} onOpenPage={(id: string) => navigate(`${groupTab(group.id, "wiki")}&pagina=${id}`)} />}</TabsContent>

        <TabsContent value="lacos" className="pt-4">{tab === "lacos" && <BondsSky group={group} characters={allChars} npcs={npcs} me={user?.uid} />}</TabsContent>

        <TabsContent value="npcs" className="pt-4"><GroupNpcs group={group} me={user?.uid} onRemoveEffect={removeEffect} /></TabsContent>

        <TabsContent value="classes" className="pt-4"><GroupClasses group={group} characters={allChars} /></TabsContent>

        <TabsContent value="diario" className="pt-4">{groupAllows(group, "journal") && <Journal group={group} me={user?.uid} />}</TabsContent>

        <TabsContent value="mesa" className="pt-4">
          <TableHero group={group} characters={allChars} who={face} view={view} live={groupBattles.length} />
          {group.isOwner && <MasterTools group={group} me={user?.uid} canEnd={allChars.length > 0} onEnd={(kind, label, text) => (kind === "session" ? setEnding(true) : endForTable(kind, label, text))} />}
          <QuickLinks group={group} />
          <SpotifyCard group={group} />
          <YoutubeCard group={group} />
          {!group.isOwner && (
            <div className="mb-6 rounded-2xl border bg-card p-4 empty:hidden"><TablePanel quiet group={group} master={false} masterName={memberName(group.ownerUid)} /></div>
          )}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="m-0 min-w-32 flex-1 text-base font-semibold">Personagens {allChars.length > 0 && <span className="font-normal text-muted-foreground">{allChars.length}</span>}</h2>
            {allChars.length > 1 && groupAllows(group, "groupChecks") && (group.isOwner || myCount > 0) && <Button size="sm" variant="outline" onClick={() => openGroupCheck({ groupId: group.id })}><Handshake /> Teste em grupo</Button>}
            {group.isOwner && characters.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button size="sm" variant="outline" title="O que aparece em cada personagem"><SlidersHorizontal /> Exibir</Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="tw w-64">
                  <DropdownMenuCheckboxItem checked={cards.stats} onCheckedChange={(v) => setCards({ stats: !!v })} onSelect={(e) => e.preventDefault()}>Defesas, atributos e afinidades</DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem checked={cards.more} onCheckedChange={(v) => setCards({ more: !!v })} onSelect={(e) => e.preventDefault()}>Traços e Laços</DropdownMenuCheckboxItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button size="sm" onClick={() => setSharing(true)}><Plus /> {myCount ? `Meus personagens (${myCount})` : "Adicionar personagem"}</Button>
          </div>
          {group.isOwner && <PartySummary characters={characters} />}
          <TableEffects
            effects={effects}
            characters={[...allChars, ...npcs.map((n) => ({ id: n.id, name: npcName(n), info: { imgurl: n.img } }))]}
            members={group.members}
            canRemove={(e) => group.isOwner || e.fromUid === user?.uid || e.targetOwner === user?.uid}
            onRemove={removeEffect}
          />
          {charsLoading && !allChars.length ? (
            <div className="aq-cards gap-4">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-36 rounded-2xl" />
              ))}
            </div>
          ) : !allChars.length ? (
            <EmptyState
              icon={UserRound}
              title="Nenhum personagem na mesa ainda"
              description="Cada jogador adiciona os próprios personagens. Todos veem quem está na mesa; a ficha completa só abre para o dono e o mestre."
              action={
                <Button onClick={() => setSharing(true)}>
                  <Plus /> Adicionar personagem
                </Button>
              }
            />
          ) : (
            <div className="flex flex-col gap-5">
              {(showPresence
                ? [
                    { key: "on", title: "Online", hint: "online ou ausente", list: sorted.filter((c) => statusOf(c.uid) !== "offline") },
                    { key: "off", title: "Offline", hint: "", list: sorted.filter((c) => statusOf(c.uid) === "offline") },
                  ]
                : [{ key: "all", title: "", hint: "", list: sorted }]
              )
                .filter((sec) => sec.list.length > 0)
                .map((sec) => (
                  <section key={sec.key} aria-label={sec.title || "Personagens"} className="flex flex-col gap-2.5">
                    {sec.title && (
                      <h3 className="m-0 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <span className={cn("size-2 rounded-full", sec.key === "on" ? "bg-emerald-500" : "bg-muted-foreground/40")} aria-hidden="true" />
                        {sec.title} <span className="font-normal tabular-nums">{sec.list.length}</span>
                      </h3>
                    )}
                    <div className="aq-cards gap-4">
                      {/* A aba já anima o painel: os cards não repetem a entrada ao voltar para ela. */}
                      <AnimatePresence initial={false}>
                        {sec.list.map((c, i) => (
                  <CharacterCard
                    key={c.id}
                    index={i}
                    character={{ ...(!loadedIds.has(c.id) && vitalsOf(c) ? { ...c, stats: vitalsOf(c) as any } : c), mood: c.uid !== user?.uid && (c as any).sheetPrefs?.hideMood ? null : (c as any).mood ?? (livePresence as any)?.states?.[c.id]?.m ?? null }}
                    hideLevel={c.uid !== user?.uid && !groupAllows(group, "showLevels")}
                    ownerName={c.uid === user?.uid ? "você" : memberName(c.uid)}
                    readOnly={c.uid !== user?.uid}
                    hideStats={c.uid !== user?.uid && !group.isOwner && !(groupAllows(group, "showVitals") && vitalsOf(c))}
                    hidden={!!c.groupHidden}
                    locked={!canOpen(c)}
                    status={showPresence ? (statusOf(c.uid) as any) : undefined}
                    lastSeen={seenOf(c.uid)}
                    statusIcons={iconsOf(c)}
                    viewerUid={user?.uid}
                    extra={group.isOwner && loadedIds.has(c.id) && (cards.stats || cards.more) ? <CharacterNumbers c={c} stats={cards.stats} more={cards.more} /> : undefined}
                    onOpen={() => openCharacter(c)}
                    action={
                      <span className="flex items-center">
                      {c.uid !== user?.uid && chatAllowed(group, c.uid || null) && group.members.some((m: any) => m.uid === c.uid) && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:text-primary"
                          title={`Mandar mensagem para ${memberName(c.uid) || "o jogador"}`}
                          aria-label={`Mandar mensagem para ${memberName(c.uid) || "o jogador"}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (view) toast("Aqui o jogador abre uma conversa particular.");
                            else openChatWindow(group.id, c.uid);
                          }}
                        >
                          <MessageCircle />
                        </Button>
                      )}
                      {canOpen(c) && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className={c.groupHidden ? "text-primary" : "text-muted-foreground hover:text-foreground"}
                          aria-pressed={!!c.groupHidden}
                          title={c.groupHidden ? "Oculto: só o dono e o mestre veem. Toque para mostrar à mesa." : "Ocultar da mesa (só o dono e o mestre veem)"}
                          aria-label={`${c.groupHidden ? "Mostrar" : "Ocultar"} ${c.name || "personagem"} ${c.groupHidden ? "à" : "da"} mesa`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCharacterHidden(c);
                          }}
                        >
                          {c.groupHidden ? <EyeOff /> : <Eye />}
                        </Button>
                      )}
                      {(c.uid === user?.uid || group.isOwner) && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:text-destructive"
                          title="Tirar da mesa"
                          aria-label={`Tirar ${c.name || "personagem"} da mesa`}
                          onClick={(e) => {
                            e.stopPropagation();
                            ask(
                              `Tirar ${c.name || "este personagem"} da mesa?`,
                              c.uid === user?.uid
                                ? "A ficha continua sua, só deixa de aparecer para a mesa. Você pode colocá-la de volta quando quiser."
                                : `A ficha continua com ${memberName(c.uid) || "o jogador"}; só sai desta mesa. O dono pode colocá-la de volta.`,
                              async () => {
                                await removeCharacterFromGroup(group.id, c.id);
                                toast.success(`${c.name || "Personagem"} saiu da mesa`);
                              }
                            );
                          }}
                        >
                          <UserMinus />
                        </Button>
                      )}
                      </span>
                    }
                  />
                        ))}
                      </AnimatePresence>
                    </div>
                  </section>
                ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="membros" className="space-y-6 pt-4">
          <JoinRequests group={group} />
          <div className="divide-y rounded-2xl border bg-card">
            {group.members.map((m) => {
              const isMe = m.uid === user?.uid;
              const count = allChars.filter((c) => c.uid === m.uid).length;
              return (
                <div key={m.uid} className="flex items-center gap-3 px-4 py-3">
                  <span className="relative">
                    <Avatar className="size-9">
                      {m.picture && <AvatarImage src={m.picture} alt="" />}
                      <AvatarFallback className="text-xs font-semibold">{initials(m.name)}</AvatarFallback>
                    </Avatar>
                    {showPresence && <span
                      className={cn("absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-card", STATUS_DOT[statusOf(m.uid)])}
                      title={STATUS_LABEL[statusOf(m.uid)]}
                    />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {m.name} {isMe && <span className="text-muted-foreground">(você)</span>}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {m.email ? `${m.email} · ` : ""}
                      {count} {count === 1 ? "personagem" : "personagens"}
                      {!isMe && statusOf(m.uid) !== "online" && seenOf(m.uid) ? ` · visto por último ${seenOf(m.uid)}` : ""}
                    </p>
                  </div>
                  {!isMe && chatAllowed(group, m.uid) && (
                    <Button variant="ghost" size="icon-sm" title={`Conversar com ${m.name}`} aria-label={`Conversar com ${m.name}`} onClick={() => openChat(m.uid)}>
                      <MessageCircle />
                    </Button>
                  )}
                  {m.role === "master" ? (
                    <Badge variant="secondary" className="gap-1">
                      <Crown className="size-3" /> Mestre
                    </Badge>
                  ) : group.isOwner ? (
                    <span className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      title={`Passar o posto de mestre para ${m.name}`}
                      onClick={() =>
                        ask(
                          `Tornar ${m.name} o mestre?`,
                          "Você vira jogador e deixa de gerenciar a mesa (convites, ajustes, exclusão). Só o novo mestre poderá devolver o posto.",
                          async () => {
                            await transferMaster(group.id, m.uid);
                            toast.success(`${m.name} agora é o mestre`);
                          }
                        )
                      }
                    >
                      <Crown /> Tornar mestre
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remover ${m.name}`}
                      onClick={() =>
                        ask(
                          `Remover ${m.name}?`,
                          "Os personagens dessa pessoa saem da mesa. Ela pode voltar com um novo convite.",
                          () => removeMember(group.id, m.uid)
                        )
                      }
                    >
                      <UserMinus />
                    </Button>
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>

          {group.isOwner && (
            <div className="grid gap-4 md:grid-cols-2">
              <JoinSettings group={group} />
              <section className="space-y-3 rounded-2xl border bg-card p-4">
                <div>
                  <h2 className="text-sm font-semibold">Link de convite</h2>
                  <p className="text-xs text-muted-foreground">
                    {{ password: "Quem abrir o link (ou digitar o código) entra como jogador ao acertar a senha.", approval: "Quem abrir o link (ou digitar o código) pode pedir para entrar, e você decide." }[(group as any).joinMode as string] || "Quem abrir o link (ou digitar o código) e fizer login entra como jogador."}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-lg bg-muted px-3 py-2 text-center font-mono text-base tracking-[0.2em]">
                    {formatCode(group.inviteCode || "")}
                  </code>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Copiar código"
                    onClick={() => copy(formatCode(group.inviteCode || ""), "code")}
                  >
                    {copied === "code" ? <Check /> : <Copy />}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => copy(inviteLink(group.inviteCode || ""), "link")}>
                    {copied === "link" ? <Check /> : <Copy />} Copiar link
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      ask(
                        "Gerar um código novo?",
                        "O link e o código atuais deixam de funcionar. Quem já está na mesa continua nela.",
                        async () => {
                          await regenerateInviteCode(group.id);
                          toast.success("Novo código gerado");
                        }
                      )
                    }
                  >
                    <RefreshCw /> Novo código
                  </Button>
                </div>
              </section>

              <section className="space-y-3 rounded-2xl border bg-card p-4">
                <div>
                  <h2 className="text-sm font-semibold">Adicionar por e-mail</h2>
                  <p className="text-xs text-muted-foreground">
                    Se a pessoa já tem conta, entra na hora. Se não, entra ao fazer o primeiro login com esse e-mail.
                  </p>
                </div>
                <form onSubmit={sendInvite} className="flex gap-2">
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jogador@email.com"
                  />
                  <Button type="submit" disabled={inviting || !email.trim()}>
                    <Mail /> Adicionar
                  </Button>
                </form>
                {group.invites.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">Aguardando primeiro login</p>
                    {group.invites.map((e) => (
                      <div key={e} className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-1.5 text-sm">
                        <span className="truncate">{e}</span>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Cancelar convite de ${e}`}
                          onClick={() => cancelInvite(group.id, e).catch((err) => toast.error(err.message))}
                        >
                          <X />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {!group.isOwner && (
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() =>
                ask("Sair da mesa?", "Seus personagens saem da mesa e você deixa de ver os dos outros.", async () => {
                  await removeMember(group.id, user!.uid, { self: true });
                  navigate("/groups");
                })
              }
            >
              <LogOut /> Sair da mesa
            </Button>
          )}
        </TabsContent>

        {group.isOwner && fields && (
          <TabsContent value="ajustes" className="pt-4">
            <div className="max-w-2xl space-y-3">
              <Fold icon={Pencil} title="Dados da mesa" help={FOLD_HELP.dados} hint="Nome, descrição, cores e imagens" start>
            <form onSubmit={saveSettings} className="space-y-5">
              <GroupForm value={fields} onChange={setFields} />
              {(
                [
                  ["avatar", "groupIcon", "Imagem de perfil", "Quadrada, 512 × 512 px. Aparece no nome da mesa, nas abas, na lista e no Discord de quem usa o app para Windows."],
                  ["image", "groupCover", "Banner", "Faixa larga, 1500 × 300 px (5 para 1). Aparece no topo da mesa e na lista. As bordas podem ser cortadas em telas estreitas: deixe o importante no centro."],
                ] as const
              ).map(([field, preset, title, text]) => (
                <div key={field} className="space-y-1.5">
                  <p className="text-sm font-medium">{title}</p>
                  <p className="text-xs text-muted-foreground">{text}</p>
                  <ImagePicker
                    value={(group as any)[field] || ""}
                    preset={preset}
                    onChange={async (img: string) => {
                      try {
                        await updateGroup(group.id, { [field]: img || null } as any);
                        toast.success(img ? `${title} salva`.replace("Banner salva", "Banner salvo") : `${title} removida`.replace("Banner removida", "Banner removido"));
                      } catch (err) {
                        toast.error((err as Error).message);
                      }
                    }}
                  />
                </div>
              ))}
              <div className="flex justify-end">
                <Button type="submit">Salvar</Button>
              </div>
            </form>
              </Fold>
              <Fold icon={Eye} title="Jogadores" help={FOLD_HELP.jogadores} hint="O que eles veem dos outros e o que podem fazer"><GroupFeatures group={group as any} /></Fold>
              <Fold icon={BookOpenText} title="Livros" help={FOLD_HELP.livros} hint="De quais livros a mesa usa conteúdo"><GroupBooks group={group} characters={characters} /></Fold>
              <Fold icon={ScrollText} title="Regras opcionais" help={FOLD_HELP.regras} hint="Regras dos livros que a mesa adotou"><GroupRules group={group} /></Fold>
              <Fold icon={DiscordIcon} title="Discord" help={FOLD_HELP.discord} hint="Convite do servidor e canal das rolagens">
                <DiscordServerForm group={group} />
                <Separator />
                <DiscordSettings group={group} />
              </Fold>
              <Fold icon={D20Icon} title="Roll20" help={FOLD_HELP.roll20} hint="Convite da campanha"><Roll20Form group={group} /></Fold>
              <Fold icon={SpotifyIcon} title="Spotify" help={FOLD_HELP.spotify} hint="Playlist da mesa"><SpotifyForm group={group} /></Fold>
              <Fold icon={YoutubeIcon} title="YouTube" help={FOLD_HELP.youtube} hint="Playlist da mesa"><YoutubeForm group={group} /></Fold>
              <div className="rounded-2xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Excluir mesa</p>
                  <p className="text-xs text-muted-foreground">As fichas continuam com os donos; só saem da mesa.</p>
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() =>
                    ask(`Excluir “${group.name}”?`, "Todos saem da mesa. Isso não pode ser desfeito.", async () => {
                      await deleteGroup(group.id);
                      navigate("/groups");
                    })
                  }
                >
                  <Trash2 /> Excluir
                </Button>
              </div>
              </div>
            </div>
          </TabsContent>
        )}
      </Tabs>

      <ShareDialog open={sharing} onOpenChange={setSharing} groupId={group.id} mine={mine} />

      <CharacterPeek character={peek} ownerName={peek ? memberName(peek.uid) : undefined} onClose={() => setPeek(null)} />
      <AlertDialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        <AlertDialogContent className="tw">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.text}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                const c = confirm;
                setConfirm(null);
                try {
                  await c?.action();
                } catch (err) {
                  toast.error((err as Error).message);
                }
              }}
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PlayerViewShell>
  );
}
