import { NPC_STATUS } from "@/libs/groupNpcs";
import { project, SPRING } from "@/lib/motion";
import * as React from "react";
import { groupTab } from "@/routes/groups/groupTabs";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Clapperboard, Gift, Inbox, Link2, MessageCircle, Sparkles, UserPlus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { auth, firestore } from "@/firebase";
import { doc, getDoc, updateDoc } from "@local-db/firestore";
import { actOnOffer } from "@local-db/offers";
import { applyHeal, healLabel } from "@/libs/healing";
import { toast } from "./toast";
import { useAuthState } from "@local-db/hooks-auth";
import { battleKey, useBattle, useLiveBattles } from "@local-db/battles";
import { chatKey, openChatWindow, useChatDock } from "@local-db/chatDock";
import { GROUPS_AVAILABLE, chatLastRead, useFeed, useGroups } from "@local-db/groups";
import { closeAlert, firstTime, holdAlert, popAlert, releaseAlert, useAlerts } from "./alertStore";

const TONE = { primary: "bg-primary text-primary-foreground", combat: "bg-emerald-600 text-white", gift: "bg-amber-500 text-black" };
const MOMENT: Record<string, string> = { scene: "Fim da cena", rest: "Descanso", session: "Fim da sessão" };
const first = (name?: string) => (name || "Alguém").split(" ")[0];

const healed = new Set<number>();
const HEAL_TTL = 6 * 3600 * 1000;

/** Cura que um aliado mandou: entra sozinha nos PV/PM, uma vez só (o aceite na API é atômico). */
export async function receiveHeal(o: any) {
  if (healed.has(o.id)) return;
  healed.add(o.id);
  try {
    await actOnOffer(o.id, "accept", o.toChar);
  } catch (e: any) {
    if (!e?.status) healed.delete(o.id); // sem rede: tenta na próxima consulta
    return;
  }
  // Cura de outro dia não vale mais.
  if (Date.now() - (o.at || 0) > HEAL_TTL) return;
  const ref = doc(firestore, "player-personal", o.toChar);
  const read = async () => ((await getDoc(ref)) as any).data()?.stats;
  try {
    const { stats, gain } = applyHeal(await read(), o) as any;
    const from = `${o.fromName || "Um aliado"} · ${o.name || "Cura"}`;
    const who = o.toName || "seu personagem";
    if (!gain.hp && !gain.mp) return void toast(`${from}: ${who} já está com o máximo`);
    await updateDoc(ref, Object.fromEntries(Object.keys(gain).map((k) => [`stats.${k}.current`, stats[k].current])));
    const undo = async () => {
      const now = await read();
      await updateDoc(ref, Object.fromEntries(Object.entries(gain).map(([k, n]) => [`stats.${k}.current`, Math.max(0, now[k].current - (n as number))])));
    };
    toast(`${from}: ${who} recuperou ${healLabel(gain)}`, "success", 10000, { action: { label: "Desfazer", run: () => void undo() } });
  } catch {
    toast.error(`Não deu para aplicar a cura de ${o.fromName || "um aliado"}: ajuste os PV na ficha.`);
  }
}

/** Pedidos dos jogadores quando o mestre está em outra tela. */
function MasterRequests({ groupId, encounterId, group }: { groupId: string; encounterId: string; group: any }) {
  const { battle } = useBattle(battleKey(groupId, encounterId)) as { battle: any };
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const told = React.useRef(new Set<string>());
  const here = pathname === `/combat-sim/${encounterId}`;
  const key = `requests:${groupId}`;
  const waiting = ((battle?.actions || []) as any[]).filter((a) => a.status === "pending");
  React.useEffect(() => {
    const fresh = waiting.filter((a) => !told.current.has(`${a.id}:${a.at}`));
    fresh.forEach((a) => told.current.add(`${a.id}:${a.at}`));
    if (here || !waiting.length) return closeAlert(key);
    if (!fresh.length) return;
    const last = fresh[fresh.length - 1];
    popAlert({
      key,
      icon: Inbox,
      tone: "combat",
      title: waiting.length > 1 ? `${waiting.length} pedidos esperando você` : `${last.name} espera você`,
      text: `${waiting.length > 1 ? `${last.name}: ` : ""}${last.title}${group ? ` · ${group.name}` : ""}`,
      flash: true,
      open: () => navigate(`/combat-sim/${encounterId}`),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle?.actions, here]);
  return null;
}

/** Observa grupos, conversas e presentes, e avisa só o que é novo. (Combate aberto e "sua vez" têm aviso próprio.) */
function Watch({ uid }: { uid: string }) {
  const { groups, loaded } = useGroups() as { groups: any[]; loaded: boolean };
  const feed = useFeed() as any;
  const battles = useLiveBattles() as any[];
  const dock = useChatDock() as any;
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const known = React.useRef<{ chat: Map<string, number> | null; groups: Map<string, Set<string>> | null }>({ chat: null, groups: null });

  // Mensagens: a primeira leitura só marca onde cada conversa está (o sino já mostra as antigas).
  React.useEffect(() => {
    if (!feed.loaded || feed.uid !== uid || !loaded) return;
    const was = known.current.chat;
    const now = new Map<string, number>(was || []);
    feed.threads.forEach((t: any) => {
      const key = chatKey(t.groupId, t.peer);
      const fresh = was && t.lastId > (was.get(key) || 0);
      now.set(key, Math.max(t.lastId, was?.get(key) || 0));
      const open = dock.focus === key || dock.windows.some((w: any) => w.key === key && !w.min);
      const g = groups.find((x) => x.id === t.groupId);
      if (!fresh || open || !g || t.lastFrom === uid || t.lastId <= chatLastRead(t.groupId, t.peer)) return;
      const from = g.members?.find((m: any) => m.uid === t.lastFrom);
      popAlert({
        key: `chat:${key}`,
        icon: MessageCircle,
        picture: from?.picture,
        title: t.peer ? from?.name || "Mensagem nova" : `${first(from?.name)} em ${g.name}`,
        text: t.lastText,
        open: () => openChatWindow(t.groupId, t.peer),
      });
    });
    known.current.chat = now;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feed, loaded]);
  // Abriu a conversa por outro caminho: o aviso dela não serve mais.
  React.useEffect(() => {
    if (dock.focus) closeAlert(`chat:${dock.focus}`);
    dock.windows.forEach((w: any) => !w.min && closeAlert(`chat:${w.key}`));
  }, [dock]);

  // Presentes: avisam uma vez por aparelho, mesmo os que chegaram com o site fechado.
  React.useEffect(() => {
    if (!feed.loaded || feed.uid !== uid) return;
    feed.gifts.forEach((o: any) => {
      if (o.kind === "heal") return void receiveHeal(o);
      if (!firstTime(`gift:${o.id}`) || pathname === `/pc-gallery/${o.toChar}`) return; // a própria ficha já avisa
      const what = o.kind === "zenit" ? `${o.amount} zênites` : o.name || "um item";
      popAlert({
        key: `gift:${o.toChar}`,
        icon: Gift,
        tone: "gift",
        title: `Presente para ${o.toName || "seu personagem"}`,
        text: `${o.fromName || "Um aliado"} mandou ${what}. Abra a ficha para receber.`,
        ms: 9000,
        open: () => navigate(`/pc-gallery/${o.toChar}`),
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feed]);

  // Efeitos, momentos, links e gente nova: compara com o que o grupo tinha antes.
  React.useEffect(() => {
    if (!loaded) return;
    const was = known.current.groups;
    const now = new Map<string, Set<string>>(was || []);
    groups.forEach((g) => {
      const seen = was?.get(g.id);
      const marks = new Set<string>(seen || []);
      const isNew = (mark: string) => {
        const fresh = !!seen && !marks.has(mark);
        marks.add(mark);
        return fresh;
      };
      const effects = (g.effects || []).filter((e: any) => isNew(`effect:${e.id}`) && e.targetOwner === uid && e.fromUid !== uid && pathname !== `/pc-gallery/${e.targetId}`);
      effects.forEach((e: any) =>
        popAlert({ key: `effect:${e.targetId}`, icon: Sparkles, title: `${e.targetName} recebeu ${e.title}`, text: `De ${e.fromName} · ${g.name}`, open: () => navigate(e.npc ? groupTab(g.id, "npcs") : `/pc-gallery/${e.targetId}`) })
      );
      Object.entries(g.moments || {}).forEach(([kind, at]) => {
        if (!isNew(`moment:${kind}:${at}`) || g.isOwner || !MOMENT[kind] || pathname.startsWith("/pc-gallery/")) return;
        popAlert({ key: `moment:${g.id}`, icon: Clapperboard, title: `${MOMENT[kind]} em ${g.name}`, text: "Suas fichas se ajustam quando você abrir." });
      });
      const links = (g.links || []).filter((l: any) => isNew(`link:${l.id}`));
      if (links.length && !g.isOwner && pathname !== `/groups/${g.id}`)
        popAlert({ key: `links:${g.id}`, icon: Link2, title: links.length > 1 ? `${links.length} links novos em ${g.name}` : `Link novo em ${g.name}`, text: links.map((l: any) => l.title).join(", "), open: () => navigate(groupTab(g.id, "info")) });
      const people = (g.members || []).filter((m: any) => isNew(`member:${m.uid}`));
      if (people.length && g.isOwner)
        popAlert({ key: `members:${g.id}`, icon: UserPlus, picture: people[0].picture, title: people.length > 1 ? `${people.length} pessoas entraram em ${g.name}` : `${people[0].name} entrou em ${g.name}`, open: () => navigate(groupTab(g.id, "membros")) });
      // NPC que o mestre acabou de mostrar ou cuja situação mudou.
      (g.npcs || []).forEach((n: any) => {
        const first = isNew(`npc:${n.id}`);
        const changed = isNew(`npc:${n.id}:${n.status}`);
        if (g.isOwner || (pathname === `/groups/${g.id}` && search.includes("aba=npcs")) || !(first || changed)) return;
        const st = NPC_STATUS[n.status as keyof typeof NPC_STATUS];
        popAlert({ key: `npc:${n.id}`, icon: st.icon, picture: n.img, title: first ? `${n.name} apareceu na mesa` : `${n.name}: ${st.label.toLowerCase()}`, text: g.name, open: () => navigate(groupTab(g.id, "npcs")) });
      });
      const asks = (g.requests || []).filter((r: any) => isNew(`ask:${r.uid}:${r.at}`));
      if (asks.length)
        popAlert({ key: `asks:${g.id}`, icon: UserPlus, picture: asks[0].picture, title: asks.length > 1 ? `${asks.length} pessoas querem entrar em ${g.name}` : `${asks[0].name} quer entrar em ${g.name}`, text: "Aprove ou recuse em Membros.", ms: 9000, open: () => navigate(groupTab(g.id, "membros")) });
      // Aprovado pelo mestre ou adicionado por e-mail.
      if (was && !seen && !g.isOwner && !pathname.startsWith("/join/") && pathname !== `/groups/${g.id}`)
        popAlert({ key: `joined:${g.id}`, icon: UserPlus, title: `Você entrou em ${g.name}`, text: "Toque para ver a mesa.", open: () => navigate(`/groups/${g.id}`) });
      now.set(g.id, marks);
    });
    known.current.groups = now;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups, loaded]);

  return <>{battles.filter((b) => b.own && b.encounterId).map((b) => <MasterRequests key={`${b.groupId}~${b.encounterId}`} groupId={b.groupId} encounterId={b.encounterId} group={groups.find((g) => g.id === b.groupId)} />)}</>;
}

/** Avisos temporários no alto da tela, em qualquer página. */
export default function Alerts() {
  const [user] = useAuthState(auth) as [{ uid: string } | null, boolean];
  const list = useAlerts();
  const dragged = React.useRef(false);
  if (!GROUPS_AVAILABLE || !user) return null;
  return (
    <>
      <Watch key={user.uid} uid={user.uid} />
      {/* Tocar no aviso não fecha a janela que estiver aberta por baixo. */}
      <section aria-label="Avisos" aria-live="polite" onPointerDown={(e) => e.stopPropagation()} className="tw aq-side-status pointer-events-none fixed inset-x-3 top-[calc(4rem+env(safe-area-inset-top))] z-[1490] flex flex-col items-end gap-2 sm:left-auto sm:right-4 sm:w-[360px]">
        <AnimatePresence initial={false} mode="popLayout">
          {list.map((a) => (
            <motion.div
              key={a.key}
              layout="position"
              data-slot="alert-popup"
              initial={{ opacity: 0, x: 40, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, transition: { duration: 0.126 } }}
              transition={{ ...SPRING }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={{ left: 0.05, right: 0.9 }}
              onDragStart={() => void (dragged.current = true)}
              onDragEnd={(_e, i) => {
                window.setTimeout(() => (dragged.current = false), 50);
                if (i.offset.x + project(i.velocity.x) > 110) closeAlert(a.key); // onde o gesto pararia
              }}
              onPointerEnter={(e) => e.pointerType === "mouse" && holdAlert(a.key)}
              onPointerLeave={(e) => e.pointerType === "mouse" && releaseAlert(a.key)}
              onFocus={() => holdAlert(a.key)}
              onBlur={() => releaseAlert(a.key)}
              className="group pointer-events-auto relative flex w-full touch-pan-y items-center overflow-hidden rounded-2xl border bg-popover pr-1.5 text-popover-foreground shadow-xl"
            >
              <button
                type="button"
                disabled={!a.open}
                onClick={() => {
                  if (dragged.current) return;
                  closeAlert(a.key);
                  a.open?.();
                }}
                className={cn("flex min-w-0 flex-1 items-center gap-3 p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", a.open && "cursor-pointer")}
              >
                {a.picture ? (
                  <span className="size-9 shrink-0 rounded-full bg-muted bg-cover bg-center" style={{ backgroundImage: `url("${a.picture}")` }} />
                ) : (
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", TONE[a.tone || "primary"])}><a.icon className="size-4" /></span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 break-words text-sm font-semibold leading-snug">{a.title}</span>
                  {a.text && <span className="line-clamp-2 break-words text-xs leading-snug text-muted-foreground">{a.text}</span>}
                </span>
              </button>
              <button type="button" aria-label="Fechar aviso" onClick={() => closeAlert(a.key)} className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                <X className="size-4" />
              </button>
              <span key={a.n} aria-hidden="true" className="aq-alert-bar absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary/60 group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused]" style={{ animationDuration: `${a.ms}ms` }} />
            </motion.div>
          ))}
        </AnimatePresence>
      </section>
    </>
  );
}
