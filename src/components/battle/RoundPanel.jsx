// Painel da rodada na tela de combate dos jogadores: de quem é a vez, quem já
// agiu (e em que ordem), quem ainda vai agir e há quanto tempo a rodada está
// rolando. Usa só o que o combate aberto já manda para a mesa.
import React from "react";
import { motion } from "motion/react";
import { Check, Clock, Hourglass, ListOrdered, SkipForward, Skull, Swords } from "lucide-react";
import { cn } from "@/lib/utils";
import { SPRING } from "@/lib/motion";
import { healthOf } from "@/libs/liveBattle";

/** Relógio que anda sozinho (a cada 30 s basta para "há 3 min"). */
function useNow(every = 30000) {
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

/** Uma linha: rosto, nome, marcas dos turnos e a situação. */
function Row({ who }) {
  const [tone, Icon, label] = PILL[who.status];
  return (
    <li className={cn("flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-1.5", who.status === "now" && "bg-emerald-500/10 ring-1 ring-emerald-500/40", who.mine && who.status !== "now" && "bg-primary/5")}>
      <Face img={who.img} name={who.name} down={who.status === "down"} className="size-8" />
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-sm font-semibold", (who.status === "done" || who.status === "down" || who.status === "skip") && "text-muted-foreground")} title={who.name}>
          {who.name}
        </span>
        {(who.turns > 1 || who.order.length > 0 || who.mine) && (
          <span className="flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
            {who.mine && <span className="font-medium text-primary">Seu</span>}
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
        <Icon className="size-3" /> {label}
      </span>
    </li>
  );
}

function Side({ title, list, on, tone }) {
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
          {list.map((w) => <Row key={w.key} who={w} />)}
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
      return { key: `pc:${m.id}`, name: c?.name || "Personagem", img: c?.info?.imgurl, mine: !!m.mine, turns: 1, used: m.acted ? 1 : 0, order: orderOf(is), status };
    });
  const enemies = (battle.npcs || []).map((n) => {
    const turns = n.turns?.length || 1;
    const used = (n.turns || []).filter(Boolean).length;
    const is = (x) => x.npc === n.key;
    const status = t?.npc === n.key ? "now" : n.state === "down" ? "down" : used >= turns ? (skipped(is) ? "skip" : "done") : "wait";
    return { key: n.key, name: n.name + (n.note ? ` ${n.note}` : ""), img: n.img, turns, used, order: orderOf(is), status };
  });
  const names = new Map([...allies, ...enemies].map((w) => [w.key, w]));
  const timeline = log.map((x, i) => ({ n: i + 1, skip: !!x.skip, who: names.get(x.pc ? `pc:${x.pc}` : x.npc) })).filter((x) => x.who);
  return { allies, enemies, timeline };
}

export default function RoundPanel({ battle, chars, className }) {
  const now = useNow();
  const [openLog, setOpenLog] = React.useState(true);
  const { allies, enemies, timeline } = roundState(battle, chars);
  const t = battle.turn;
  const current = [...allies, ...enemies].find((w) => w.status === "now");
  const left = [...allies, ...enemies].filter((w) => w.status === "wait").length;
  const sideText = battle.init ? "Teste de Iniciativa" : current ? null : { pc: "Vez dos jogadores", npc: "Vez dos adversários", end: "Todos agiram nesta rodada" }[battle.side];
  const roundSince = since(battle.roundAt, now);
  const fightSince = since(battle.openedAt, now);
  return (
    <section aria-label={`Rodada ${battle.round}`} className={cn("flex flex-col gap-3 rounded-2xl border bg-card p-3 sm:p-4", className)}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="m-0 text-base font-bold">Rodada {battle.round}</h2>
        {roundSince && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3.5" /> começou {roundSince}
          </span>
        )}
        {fightSince && fightSince !== roundSince && <span className="text-xs text-muted-foreground">· combate aberto {fightSince}</span>}
        <span className="ml-auto text-xs font-medium tabular-nums text-muted-foreground">{left ? (left === 1 ? "Falta 1 a agir" : `Faltam ${left} a agir`) : "Ninguém falta agir"}</span>
      </header>

      <div className={cn("flex items-center gap-2.5 rounded-xl px-3 py-2", current ? "bg-emerald-500/10" : "bg-muted/60")} role="status">
        {current ? (
          <>
            <Face img={current.img} name={current.name} className="size-9" />
            <span className="min-w-0 flex-1">
              <span className="block text-[0.6875rem] font-medium text-muted-foreground">Turno atual</span>
              <span className="block truncate text-sm font-bold">{current.mine ? `${current.name} (sua vez!)` : current.name}</span>
            </span>
            <span className="rounded-md bg-muted px-1.5 text-[0.6875rem] font-semibold text-muted-foreground">{t?.pc ? "Aliados" : "Adversários"}</span>
          </>
        ) : (
          <span className="text-sm font-semibold">{sideText || "Esperando o mestre marcar a vez"}</span>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Side title="Aliados" list={allies} on={battle.side === "pc"} tone="bg-sky-600" />
        <Side title="Adversários" list={enemies} on={battle.side === "npc"} tone="bg-rose-600" />
      </div>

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
