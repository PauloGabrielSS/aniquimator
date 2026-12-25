// Painel da rodada na tela de combate dos jogadores: de quem é a vez, quem já
// agiu (e em que ordem), quem ainda vai agir e há quanto tempo a rodada está
// rolando. Usa só o que o combate aberto já manda para a mesa.
import React from "react";
import { motion } from "motion/react";
import { Check, Clock, Columns2, EyeOff, Hand, Hourglass, ListOrdered, Rows2, SkipForward, Skull, Swords } from "lucide-react";
import { cn } from "@/lib/utils";
import { SPRING } from "@/lib/motion";
import { healthOf } from "@/libs/liveBattle";

/** Relógio que anda sozinho (a cada 30 s basta para "há 3 min"). */
export function useNow(every = 30000) {
  const [now, setNow] = React.useState(Date.now);
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [every]);
  return now;
}

export function since(at, now) {
  if (!at) return null;
  const min = Math.max(0, Math.floor((now - at) / 60000));
  if (min < 1) return "agora há pouco";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  return `há ${h} h${min % 60 ? ` ${min % 60} min` : ""}`;
}

function Face({ img, name, down, className }) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-[0.625rem] font-bold text-muted-foreground", className)}>
      {img ? <span className={cn("absolute inset-0 bg-cover bg-center", down && "grayscale")} style={{ backgroundImage: `url("${img}")` }} /> : (name || "?").slice(0, 2).toUpperCase()}
    </span>
  );
}

const PILL = {
  now: ["bg-emerald-600 text-white", Swords, "Agindo"],
  wait: ["bg-primary/12 text-primary", Hourglass, "Vai agir"],
  done: ["bg-muted text-muted-foreground", Check, "Já agiu"],
  skip: ["bg-muted text-muted-foreground", SkipForward, "Pulou"],
  down: ["bg-muted text-muted-foreground", Skull, "Caído"],
};

/** Uma linha: rosto, nome, marcas dos turnos e a situação. Com `onPick` (mestre), toca para dar a vez. */
function Row({ who, onPick }) {
  const [tone, Icon, label] = PILL[who.status];
  const pick = onPick && who.status === "wait" ? () => onPick(who) : null;
  const Tag = pick ? "button" : "div";
  return (
    <li className="list-none">
    <Tag {...(pick && { type: "button", onClick: pick, title: `Dar a vez para ${who.name}` })} className={cn("flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left", who.status === "now" && "bg-emerald-500/10 ring-1 ring-emerald-500/40", who.mine && who.status !== "now" && "bg-primary/5", pick && "outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring", who.hidden && "opacity-70")}>
      <Face img={who.img} name={who.name} down={who.status === "down"} className="size-8" />
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-sm font-semibold", (who.status === "done" || who.status === "down" || who.status === "skip") && "text-muted-foreground")} title={who.name}>
          {who.name}
        </span>
        {(who.turns > 1 || who.order.length > 0 || who.mine || who.hidden) && (
          <span className="flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
            {who.mine && <span className="font-medium text-primary">Seu</span>}
            {who.hidden && <span className="inline-flex items-center gap-0.5 font-medium"><EyeOff className="size-3" /> Escondido</span>}
            {who.turns > 1 && (
              <span className="inline-flex items-center gap-0.5" aria-label={`${who.used} de ${who.turns} turnos`}>
                {Array.from({ length: who.turns }, (_, i) => (
                  <span key={i} className={cn("size-1.5 rounded-full", i < who.used ? "bg-muted-foreground/70" : "bg-primary")} />
                ))}
                <span className="ml-0.5 tabular-nums">{who.used}/{who.turns}</span>
              </span>
            )}
            {who.order.length > 0 && <span className="tabular-nums">{who.order.map((n) => `${n}º`).join(", ")} a agir</span>}
          </span>
        )}
      </span>
      <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.6875rem] font-semibold", tone)}>
        {pick ? <><Hand className="size-3" /> Dar a vez</> : <><Icon className="size-3" /> {label}</>}
      </span>
    </Tag>
    </li>
  );
}

function SideBar({ title, list, tone }) {
  const used = list.reduce((s, w) => s + w.used, 0);
  const total = list.reduce((s, w) => s + (w.status === "down" ? w.used : w.turns), 0);
  return (
    <span className="flex min-w-36 flex-1 items-center gap-2 text-xs">
      <span className={cn("size-2.5 shrink-0 rounded-sm", tone)} aria-hidden />
      <b className="font-semibold">{title}</b>
      <span className="tabular-nums text-muted-foreground">{used}/{total}</span>
      <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
        <motion.span className={cn("block h-full rounded-full", tone)} initial={false} animate={{ width: total ? `${(used / total) * 100}%` : 0 }} transition={{ ...SPRING }} />
      </span>
    </span>
  );
}

function Side({ title, list, on, tone, onPick }) {
  const used = list.reduce((s, w) => s + w.used, 0);
  const total = list.reduce((s, w) => s + (w.status === "down" ? w.used : w.turns), 0);
  return (
    <section className="min-w-0">
      <h3 className="m-0 mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">
        <span className={cn("size-2.5 rounded-sm", tone)} aria-hidden />
        {title}
        <span className="text-[0.6875rem] font-medium tabular-nums text-muted-foreground">Turnos {used}/{total}</span>
        {on && <span className="ml-auto rounded-md bg-emerald-600 px-1.5 text-[0.6875rem] font-bold text-white">Vez deles</span>}
      </h3>
      {total > 0 && (
        <div className="mb-1.5 h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`${title}: ${used} de ${total} turnos feitos`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={used}>
          <motion.div className={cn("h-full rounded-full", tone)} initial={false} animate={{ width: `${(used / total) * 100}%` }} transition={{ ...SPRING }} />
        </div>
      )}
      {list.length ? (
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {list.map((w) => <Row key={w.key} who={w} onPick={onPick} />)}
        </ul>
      ) : (
        <p className="m-0 px-2 py-2 text-xs text-muted-foreground">Ninguém à vista.</p>
      )}
    </section>
  );
}

/** Monta, para cada lado, quem já agiu e quem falta, com a ordem desta rodada. */
export function roundState(battle, chars) {
  const log = battle.log || [];
  const orderOf = (match) => log.flatMap((x, i) => (match(x) ? [i + 1] : []));
  const skipped = (match) => log.some((x) => match(x) && x.skip);
  const t = battle.turn;
  const allies = (battle.party || [])
    .filter((m) => chars.has(m.id))
    .map((m) => {
      const c = chars.get(m.id);
      const hp = m.state?.v?.hp;
      const down = hp ? healthOf(hp[0], hp[1]) === "down" : false;
      const is = (x) => x.pc === m.id;
      const status = t?.pc === m.id ? "now" : m.acted ? (skipped(is) ? "skip" : "done") : down ? "down" : "wait";
      return { key: `pc:${m.id}`, ref: { pc: m.id }, side: m.g === "npc" ? "npc" : "pc", name: c?.name || "Personagem", img: c?.info?.imgurl, mine: !!m.mine, turns: 1, used: m.acted ? 1 : 0, order: orderOf(is), status };
    });
  const enemies = (battle.npcs || []).map((n) => {
    const turns = n.turns?.length || 1;
    const used = (n.turns || []).filter(Boolean).length;
    const is = (x) => x.npc === n.key;
    const status = t?.npc === n.key ? "now" : n.state === "down" ? "down" : used >= turns ? (skipped(is) ? "skip" : "done") : "wait";
    return { key: n.key, ref: { npc: n.key }, side: n.g === "pc" ? "pc" : "npc", hidden: !!n.hidden, name: n.name + (n.note ? ` ${n.note}` : ""), img: n.img, turns, used, order: orderOf(is), status };
  });
  const names = new Map([...allies, ...enemies].map((w) => [w.key, w]));
  const timeline = log.map((x, i) => ({ n: i + 1, skip: !!x.skip, who: names.get(x.pc ? `pc:${x.pc}` : x.npc) })).filter((x) => x.who);
  // Grupos do combate: um NPC aliado fica com os jogadores, e um jogador do outro grupo, com os adversários.
  const all = [...allies, ...enemies];
  return { allies: all.filter((w) => w.side === "pc"), enemies: all.filter((w) => w.side === "npc"), timeline };
}

/** Na horizontal: todos numa faixa, na ordem da rodada (quem agiu, quem age, quem falta). */
function Strip({ allies, enemies, side, onPick }) {
  const all = [...allies, ...enemies];
  const first = (w) => (w.order.length ? w.order[0] : 999);
  const waiting = side === "npc" ? [...enemies, ...allies] : [...allies, ...enemies];
  const list = [
    ...all.filter((w) => w.status === "done" || w.status === "skip").sort((a, b) => first(a) - first(b)),
    ...all.filter((w) => w.status === "now"),
    ...waiting.filter((w) => w.status === "wait"),
    ...all.filter((w) => w.status === "down" && !w.order.length),
  ];
  return (
    <ol className="m-0 flex list-none snap-x gap-2 overflow-x-auto p-0 pb-1.5" aria-label="Ordem da rodada">
      {list.map((w) => {
        const [tone, Icon, label] = PILL[w.status];
        const pick = onPick && w.status === "wait" ? () => onPick(w) : null;
        const Tag = pick ? "button" : "div";
        return (
          <li key={w.key} className="shrink-0 snap-start list-none">
            <Tag
              {...(pick && { type: "button", onClick: pick, title: `Dar a vez para ${w.name}` })}
              className={cn(
                "relative flex w-24 flex-col items-center gap-1 rounded-xl border border-t-4 bg-background/60 px-1.5 pb-1.5 pt-2 text-center",
                w.side === "pc" ? "border-t-sky-600" : "border-t-rose-600",
                w.status === "now" && "border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/30",
                (w.status === "done" || w.status === "skip" || w.status === "down") && "opacity-65",
                w.hidden && "border-dashed",
                pick && "outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              )}
            >
              {w.order.length > 0 && <span className="absolute left-1 top-1 rounded bg-muted px-1 text-[0.625rem] font-bold tabular-nums text-muted-foreground">{w.order.at(-1)}º</span>}
              {w.hidden && <EyeOff className="absolute right-1 top-1 size-3 text-muted-foreground" aria-label="Escondido" />}
              <Face img={w.img} name={w.name} down={w.status === "down"} className="size-10" />
              <span className="w-full truncate text-xs font-semibold" title={w.name}>{w.name}</span>
              {w.turns > 1 && <span className="text-[0.625rem] tabular-nums text-muted-foreground">{w.used}/{w.turns} turnos</span>}
              <span className={cn("inline-flex items-center gap-0.5 whitespace-nowrap rounded px-1 text-[0.625rem] font-semibold", tone)}>
                {pick ? <><Hand className="size-2.5" /> Dar a vez</> : <><Icon className="size-2.5" /> {label}</>}
              </span>
            </Tag>
          </li>
        );
      })}
    </ol>
  );
}

const ORIENT_KEY = "aniq.roundOrient";
/** Direção escolhida pelo jogador neste aparelho. */
function useLocalOrient() {
  const [o, setO] = React.useState(() => {
    try {
      return localStorage.getItem(ORIENT_KEY) === "h" ? "h" : "v";
    } catch {
      return "v";
    }
  });
  const pick = (v) => {
    setO(v);
    try {
      localStorage.setItem(ORIENT_KEY, v);
    } catch {
      /* opcional */
    }
  };
  return [o, pick];
}

/**
 * `orient`: "v" (lados em colunas, um embaixo do outro no celular) ou "h" (faixa na ordem).
 * Sem `orient`, o painel tem a própria troca e lembra no aparelho (tela dos jogadores).
 * `bare`: sem o card (dentro de um painel do mestre). `onPick(quem)`: o mestre dá a vez.
 * `actions`: botões extras ao lado do turno atual (mestre: voltar, pular, avançar).
 */
export default function RoundPanel({ battle, chars, className, orient, bare, onPick, actions }) {
  const now = useNow();
  const [openLog, setOpenLog] = React.useState(true);
  const [localOrient, setLocalOrient] = useLocalOrient();
  const dir = orient || localOrient;
  const { allies, enemies, timeline } = roundState(battle, chars);
  const t = battle.turn;
  const current = [...allies, ...enemies].find((w) => w.status === "now");
  const left = [...allies, ...enemies].filter((w) => w.status === "wait").length;
  const gA = battle.groups?.pc || "Aliados";
  const gB = battle.groups?.npc || "Adversários";
  const sideText = battle.init ? "Teste de Iniciativa" : current ? null : { pc: battle.groups?.pc ? `Vez de ${gA}` : "Vez dos jogadores", npc: battle.groups?.npc ? `Vez de ${gB}` : "Vez dos adversários", end: "Todos agiram nesta rodada" }[battle.side];
  const roundSince = since(battle.roundAt, now);
  const fightSince = since(battle.openedAt, now);
  return (
    <section aria-label={`Rodada ${battle.round}`} className={cn("flex min-w-0 flex-col gap-3", !bare && "rounded-2xl border bg-card p-3 sm:p-4", className)}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="m-0 text-base font-bold">Rodada {battle.round}</h2>
        {roundSince && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3.5" /> começou {roundSince}
          </span>
        )}
        {fightSince && fightSince !== roundSince && <span className="text-xs text-muted-foreground">· combate aberto {fightSince}</span>}
        <span className="ml-auto text-xs font-medium tabular-nums text-muted-foreground">{left ? (left === 1 ? "Falta 1 a agir" : `Faltam ${left} a agir`) : "Ninguém falta agir"}</span>
        {!orient && (
          <span role="radiogroup" aria-label="Direção do painel" className="inline-flex items-center rounded-lg bg-muted p-0.5">
            {[["v", "Lados em colunas", Rows2], ["h", "Faixa na ordem", Columns2]].map(([o, label, Icon]) => (
              <button key={o} type="button" role="radio" aria-checked={dir === o} aria-label={label} title={label} onClick={() => setLocalOrient(o)} className={cn("grid size-7 place-items-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", dir === o ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                <Icon className="size-3.5" />
              </button>
            ))}
          </span>
        )}
      </header>

      <div className={cn("flex flex-wrap items-center gap-2.5 rounded-xl px-3 py-2", current ? "bg-emerald-500/10" : "bg-muted/60")}>
        <div className="flex min-w-48 flex-1 items-center gap-2.5" role="status">
          {current ? (
            <>
              <Face img={current.img} name={current.name} className="size-9" />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.6875rem] font-medium text-muted-foreground">Turno atual · {current.side === "pc" ? gA : gB}</span>
                <span className="block truncate text-sm font-bold">{current.mine ? `${current.name} (sua vez!)` : current.name}</span>
              </span>
            </>
          ) : (
            <span className="text-sm font-semibold">{sideText || (onPick ? "Toque em quem vai agir para dar a vez" : "Esperando o mestre marcar a vez")}</span>
          )}
        </div>
        {actions}
      </div>

      {dir === "h" ? (
        <>
          <Strip allies={allies} enemies={enemies} side={battle.side} onPick={onPick} />
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <SideBar title={gA} list={allies} tone="bg-sky-600" />
            <SideBar title={gB} list={enemies} tone="bg-rose-600" />
          </div>
        </>
      ) : (
        <div className="@container">
          <div className="grid gap-3 @lg:grid-cols-2">
            <Side title={gA} list={allies} on={battle.side === "pc"} tone="bg-sky-600" onPick={onPick} />
            <Side title={gB} list={enemies} on={battle.side === "npc"} tone="bg-rose-600" onPick={onPick} />
          </div>
        </div>
      )}

      <details className="group rounded-xl border px-3 py-2" open={openLog} onToggle={(e) => setOpenLog(e.currentTarget.open)}>
        <summary className="flex min-h-8 cursor-pointer list-none items-center gap-1.5 text-sm font-semibold">
          <ListOrdered className="size-4" /> Ordem desta rodada
          <span className="ml-auto text-xs font-normal text-muted-foreground">{timeline.length ? `${timeline.length} ${timeline.length === 1 ? "turno" : "turnos"}` : "ninguém agiu ainda"}</span>
        </summary>
        <ol className="m-0 mt-1.5 flex max-w-md list-none flex-col gap-1 p-0">
          <li className="text-xs text-muted-foreground">Início da rodada {battle.round}{roundSince ? `, ${roundSince}` : ""}.</li>
          {timeline.map((x) => (
            <li key={x.n} className="flex items-center gap-2 text-sm">
              <span className="w-6 shrink-0 text-right text-xs font-semibold tabular-nums text-muted-foreground">{x.n}º</span>
              <Face img={x.who.img} name={x.who.name} className="size-6" />
              <span className="min-w-0 flex-1 truncate">{x.who.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{x.skip ? "pulou" : "agiu"}</span>
            </li>
          ))}
          {current && (
            <li className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              <span className="w-6 shrink-0 text-right text-xs tabular-nums">{timeline.length + 1}º</span>
              <Face img={current.img} name={current.name} className="size-6" />
              <span className="min-w-0 flex-1 truncate">{current.name}</span>
              <span className="shrink-0 text-xs">agindo</span>
            </li>
          )}
        </ol>
      </details>
    </section>
  );
}
