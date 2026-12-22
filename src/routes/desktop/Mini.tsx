import * as React from "react";
import { Boxes, Check, Droplet, Heart, Maximize2, Pin, PinOff, Skull, Swords } from "lucide-react";
import { cn } from "@/lib/utils";
import { desktop } from "@/lib/desktop";
import { auth, firestore } from "@/firebase";
import { useAuthState } from "@local-db/hooks-auth";
import { collection, query, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { useBattle } from "@local-db/battles";
import { useGroups } from "@local-db/groups";
import { HEALTH, healthOf } from "@/libs/liveBattle";
import { statusName } from "@/libs/combat";

// Mini-janela do app para Windows (rota /mini): fica por cima das outras
// janelas e só mostra. Para mexer na ficha, "Abrir no app" leva à janela principal.

const PICK = "aniq.mini.pick";
const CONDS = ["slow", "dazed", "weak", "shaken", "enraged", "poisoned"];
const VITALS = [
  ["hp", "PV", Heart, "var(--aq-hp, #e11d48)"],
  ["mp", "PM", Droplet, "var(--aq-mp, #0284c7)"],
  ["ip", "PI", Boxes, "var(--aq-ip, #059669)"],
] as const;
const TONE: Record<string, string> = {
  ok: "text-emerald-700 dark:text-emerald-300",
  hurt: "text-amber-700 dark:text-amber-300",
  crisis: "text-rose-700 dark:text-rose-300",
  down: "text-muted-foreground",
};

const readPick = () => {
  try {
    return localStorage.getItem(PICK) || "";
  } catch {
    return "";
  }
};

function Bar({ label, icon: Icon, color, cur, max }: { label: string; icon: React.ElementType; color: string; cur: number; max: number }) {
  const pct = max ? Math.max(0, Math.min(100, (cur / max) * 100)) : 0;
  return (
    <div className="flex items-center gap-1.5 text-xs" title={label}>
      <Icon className="size-3.5 shrink-0" style={{ color }} />
      <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
        <span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: color }} />
      </span>
      <span className="w-16 shrink-0 text-right font-semibold tabular-nums">
        {cur}
        <span className="font-normal text-muted-foreground">/{max}</span>
      </span>
    </div>
  );
}

function Conds({ list }: { list: string[] }) {
  if (!list.length) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {list.map((c) => (
        <span key={c} className="rounded-md bg-rose-500/10 px-1.5 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-300">{statusName(c)}</span>
      ))}
    </div>
  );
}

/** Ficha do personagem: PV, PM, PI e condições, como estão salvos agora. */
function MyCharacter({ c }: { c: any }) {
  const hp = c.stats?.hp || {};
  const crisis = Number(hp.max) > 0 && Number(hp.current) <= Math.floor(Number(hp.max) / 2);
  const conds = CONDS.filter((k) => c.statuses?.[k]);
  const img = c.info?.imgurl;
  return (
    <section className="flex flex-col gap-2 rounded-2xl border bg-card p-3">
      <div className="flex items-center gap-2.5">
        {img ? <img src={img} alt="" className="size-10 shrink-0 rounded-xl object-cover" /> : <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-sm font-bold">{(c.name || "?").slice(0, 1)}</span>}
        <div className="min-w-0 flex-1">
          <p className="m-0 truncate text-sm font-semibold leading-tight">{c.name || "Sem nome"}</p>
          <p className="m-0 text-[11px] text-muted-foreground">
            Nível {c.lvl || 1}
            {crisis && <b className="ml-1.5 text-rose-600 dark:text-rose-400">Em crise</b>}
          </p>
        </div>
      </div>
      {VITALS.map(([k, label, icon, color]) => {
        const s = c.stats?.[k];
        return s ? <Bar key={k} label={label} icon={icon} color={color} cur={Number(s.current) || 0} max={Number(s.max) || 0} /> : null;
      })}
      <Conds list={conds} />
    </section>
  );
}

/** Procura o combate aberto de uma mesa e conta para o painel. */
function Probe({ gid, onBattle }: { gid: string; onBattle: (gid: string, b: any) => void }) {
  const { battle } = useBattle(gid) as { battle: any };
  React.useEffect(() => onBattle(gid, battle), [gid, battle, onBattle]);
  return null;
}

function Order({ battle, group, mineId }: { battle: any; group: any; mineId?: string }) {
  const chars = new Map<string, any>((group?.characters || []).map((c: any) => [c.id, c]));
  const t = battle.turn;
  const mineTurn = t?.pc && (t.pc === mineId || battle.party.find((m: any) => m.id === t.pc)?.mine);
  const whose = battle.init
    ? "Teste de Iniciativa!"
    : t?.pc
      ? mineTurn ? "Sua vez!" : `Vez de ${chars.get(t.pc)?.name || "um aliado"}`
      : t?.npc
        ? `Vez de ${battle.npcs.find((n: any) => n.key === t.npc)?.name || "um adversário"}`
        : { pc: "Vez dos jogadores", npc: "Vez dos adversários", end: "Todos agiram" }[battle.side as string] || "";
  const party = (battle.party || []).filter((m: any) => chars.has(m.id));
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Swords className="size-4 shrink-0 text-primary" />
        <p className="m-0 min-w-0 flex-1 truncate text-sm font-semibold">{battle.title}</p>
        <span className="shrink-0 text-xs text-muted-foreground">Rodada <b className="text-foreground tabular-nums">{battle.round}</b></span>
      </div>
      {whose && <p role="status" className={cn("m-0 rounded-lg px-2 py-1.5 text-center text-xs font-bold", mineTurn ? "bg-emerald-600 text-white" : "bg-muted")}>{whose}</p>}
      <ul className="m-0 flex flex-col gap-1 p-0">
        {party.map((m: any) => {
          const v = m.state?.v;
          const health = v?.hp ? healthOf(v.hp[0], v.hp[1]) : null;
          return (
            <li key={m.id} className={cn("flex list-none items-center gap-2 rounded-lg border px-2 py-1.5 text-xs", t?.pc === m.id && "border-emerald-500/60 ring-1 ring-emerald-500/40", m.mine && "bg-primary/5")}>
              <span className="min-w-0 flex-1 truncate font-medium">{chars.get(m.id)?.name || "Personagem"}</span>
              {v?.hp && <span className={cn("tabular-nums", health && TONE[health])}>{v.hp[0]}/{v.hp[1]}</span>}
              {m.acted && <Check className="size-3.5 text-muted-foreground" aria-label="Já agiu" />}
            </li>
          );
        })}
        {(battle.npcs || []).map((n: any) => {
          const done = n.turns?.length && n.turns.every(Boolean);
          return (
            <li key={n.key} className={cn("flex list-none items-center gap-2 rounded-lg border border-dashed px-2 py-1.5 text-xs", t?.npc === n.key && n.state !== "down" && "border-solid border-emerald-500/60 ring-1 ring-emerald-500/40", n.state === "down" && "opacity-60")}>
              {n.state === "down" && <Skull className="size-3.5 shrink-0" />}
              <span className="min-w-0 flex-1 truncate">{n.name}</span>
              <span className={cn("shrink-0", TONE[n.state])}>{n.hp ? `${n.hp[0]}/${n.hp[1]}` : HEALTH[n.state as keyof typeof HEALTH]}</span>
              {done && <Check className="size-3.5 text-muted-foreground" aria-label="Já agiu" />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function Mini() {
  const [user] = useAuthState(auth) as [{ uid: string } | null, boolean];
  const q = React.useMemo(() => (user ? query(collection(firestore, "player-personal"), where("uid", "==", user.uid)) : null), [user]);
  const [list] = useCollectionData(q, { idField: "id" }) as [any[] | undefined];
  const { groups } = useGroups() as { groups: any[] };
  const [pick, setPickState] = React.useState(readPick);
  const [pinned, setPinned] = React.useState(true);
  const [battles, setBattles] = React.useState<Record<string, any>>({});

  React.useEffect(() => {
    document.title = "Aniquimator · mini";
    desktop?.miniPinned?.().then(setPinned, () => {});
  }, []);

  const chars = [...(list || [])].sort((a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR"));
  const mastered = groups.filter((g) => g.isOwner);
  const options = [...chars.map((c) => ({ id: `pc:${c.id}`, label: c.name || "Sem nome" })), ...mastered.map((g) => ({ id: `group:${g.id}`, label: `${g.name} (mestre)` }))];
  const current = options.find((o) => o.id === pick) ? pick : options[0]?.id || "";
  const setPick = (v: string) => {
    setPickState(v);
    try {
      localStorage.setItem(PICK, v);
    } catch {
      /* vale até fechar */
    }
  };
  const [kind, id] = current.split(":");
  const char = kind === "pc" ? chars.find((c) => c.id === id) : undefined;
  const gids: string[] = kind === "group" ? [id] : (Array.isArray(char?.groups) ? char.groups : []).filter((g: unknown) => typeof g === "string");
  const onBattle = React.useCallback((gid: string, b: any) => setBattles((was) => (was[gid] === b ? was : { ...was, [gid]: b })), []);
  const gid = gids.find((g) => battles[g] && (kind === "group" || battles[g].party?.some((m: any) => m.id === id)));
  const battle = gid ? battles[gid] : null;

  const togglePin = () => desktop?.setMiniPinned?.(!pinned).then(setPinned, () => {});
  const openMain = () => desktop?.show?.(kind === "pc" ? `/pc-gallery/${id}` : kind === "group" ? `/groups/${id}` : "/");

  return (
    <div className="tw flex min-h-screen flex-col gap-3 bg-background p-3 text-foreground">
      {gids.map((g) => <Probe key={g} gid={g} onBattle={onBattle} />)}
      <header className="flex items-center gap-1.5">
        <img src="/aniquimator-emblem.svg" alt="" className="size-5 shrink-0" />
        <select aria-label="O que mostrar" value={current} onChange={(e) => setPick(e.target.value)} className="h-8 min-w-0 flex-1 rounded-lg border bg-card px-2 text-sm">
          {options.length === 0 && <option value="">Nada para mostrar</option>}
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
        <button type="button" onClick={togglePin} aria-pressed={pinned} title={pinned ? "Fixada por cima das outras janelas (clique para soltar)" : "Fixar por cima das outras janelas"} className={cn("grid size-8 shrink-0 place-items-center rounded-lg border", pinned ? "border-primary bg-primary/12 text-primary" : "text-muted-foreground hover:bg-muted")}>
          {pinned ? <Pin className="size-4" /> : <PinOff className="size-4" />}
        </button>
        <button type="button" onClick={openMain} title="Abrir na janela principal" aria-label="Abrir na janela principal" className="grid size-8 shrink-0 place-items-center rounded-lg border text-muted-foreground hover:bg-muted">
          <Maximize2 className="size-4" />
        </button>
      </header>
      {!options.length && list && (
        <p className="m-0 rounded-2xl border border-dashed p-4 text-center text-sm text-muted-foreground">Crie um personagem ou uma mesa para acompanhar aqui.</p>
      )}
      {char && <MyCharacter c={char} />}
      {battle ? (
        <Order battle={battle} group={groups.find((g) => g.id === gid)} mineId={char?.id} />
      ) : (
        current && <p className="m-0 text-center text-xs text-muted-foreground">{kind === "group" ? "Nenhum combate aberto nesta mesa." : "Sem combate agora. Quando o mestre abrir um, a ordem aparece aqui."}</p>
      )}
    </div>
  );
}
