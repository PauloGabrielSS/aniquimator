import * as React from "react";
import SpringFill from "@/components/shell/SpringFill";
import { useParams } from "react-router-dom";
import { Hourglass, Skull, Swords } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBattle } from "@local-db/battles";
import { useGroups } from "@local-db/groups";
import { api } from "@local-db/session";
import { HEALTH, healthOf } from "@/libs/liveBattle";
import { statusName } from "@/libs/combat";
// @ts-ignore módulo em JSX
import ZonesBoard, { zoneTokens } from "@/components/combatSim/ZonesBoard";
import BattleBoard from "@/components/combatSim/BattleBoard";

// Tela para os jogadores (rota /tv/:mesa): para pôr num segundo monitor ou na
// TV da mesa presencial. Mostra só o que os jogadores já veem: o combate aberto
// para a mesa, o que o mestre mostrou e os relógios liberados. Nada só do mestre.

const SHOWN_MS = 15 * 60 * 1000; // o que foi mostrado fica na tela por 15 min
const TONE: Record<string, string> = { ok: "text-emerald-300", hurt: "text-amber-300", crisis: "text-rose-300", down: "text-white/50" };

function Hp({ cur, max }: { cur: number; max: number }) {
  const pct = max ? Math.max(0, Math.min(100, (cur / max) * 100)) : 0;
  return (
    <span className="flex items-center gap-3">
      <span className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
        <SpringFill pct={pct} color="var(--aq-hp, #e11d48)" />
      </span>
      <b className="w-24 text-right tabular-nums">{cur}/{max}</b>
    </span>
  );
}

export default function TableTv() {
  const { groupId = "" } = useParams();
  const { groups, loaded } = useGroups() as { groups: any[]; loaded: boolean };
  const group = groups.find((g) => g.id === groupId);
  const { battle } = useBattle(groupId || null) as { battle: any };
  const [table, setTable] = React.useState<{ handouts: any[]; clocks: any[] }>({ handouts: [], clocks: [] });

  React.useEffect(() => {
    document.title = group ? `${group.name} · tela da mesa` : "Tela da mesa";
  }, [group]);
  // A mesa como os jogadores veem (?as=player: nada escondido do mestre),
  // conferida a cada 6 s. A API responde da memória.
  React.useEffect(() => {
    if (!groupId) return undefined;
    let alive = true;
    const load = () =>
      api("GET", `/api/groups/${encodeURIComponent(groupId)}/table?as=player`)
        .then((r: any) => alive && r?.table && setTable(r.table))
        .catch(() => {});
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 6000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [groupId]);

  if (loaded && !group) {
    return <div className="tw grid min-h-screen place-items-center bg-[#0b0d14] p-8 text-center text-xl text-white/70">Esta mesa não está entre as suas.</div>;
  }
  return <TvView name={group?.name || "Mesa"} characters={group?.characters || []} battle={battle} table={table} />;
}

/** O que a tela mostra: serve à Tela da mesa e ao link de espectador. */
export function TvView({ name, characters, battle, table, note }: { name: string; characters: any[]; battle: any; table: { handouts: any[]; clocks: any[] }; note?: React.ReactNode }) {
  const [now, setNow] = React.useState(Date.now());
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 6000);
    return () => clearInterval(t);
  }, []);
  const group = { name, characters };
  const shown = (table.handouts || []).filter((h) => h.shownAt && now - h.shownAt < SHOWN_MS).sort((a, b) => b.shownAt - a.shownAt)[0];
  const clocks = table.clocks || [];
  const chars = new Map<string, any>((group?.characters || []).filter((c: any) => !c.groupHidden).map((c: any) => [c.id, c]));
  const t = battle?.turn || {};
  const whose = !battle || battle.calm
    ? ""
    : battle.init
      ? "Teste de Iniciativa!"
      : t.pc
        ? `Vez de ${chars.get(t.pc)?.name || "um aliado"}`
        : t.npc
          ? `Vez de ${battle.npcs.find((n: any) => n.key === t.npc)?.name || "um adversário"}`
          : ({ pc: "Vez dos jogadores", npc: "Vez dos adversários", end: "Todos agiram" } as Record<string, string>)[battle.side] || "";

  return (
    <div className="tw flex min-h-screen flex-col gap-6 bg-[#0b0d14] p-8 text-white">
      <header className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <h1 className="m-0 text-4xl font-bold">{group?.name || "Mesa"}</h1>
        {battle && (
          <p className="m-0 flex items-center gap-2 text-2xl text-white/80">
            <Swords className="size-6" /> {battle.title} {!battle.calm && <>· Rodada <b className="text-white tabular-nums">{battle.round}</b></>}
          </p>
        )}
        {whose && <p role="status" className="m-0 ml-auto rounded-2xl bg-emerald-500/20 px-5 py-2 text-3xl font-bold text-emerald-200">{whose}</p>}
        {note}
      </header>

      <div className={cn("grid flex-1 gap-6", battle && shown ? "lg:grid-cols-[3fr_2fr]" : "")}>
        {battle && (
          <main className="grid content-start gap-6 md:grid-cols-2">
            <section className="flex flex-col gap-3">
              <h2 className="m-0 text-xl uppercase tracking-wider text-white/60">Grupo</h2>
              {(battle.party || []).filter((m: any) => chars.has(m.id)).map((m: any) => {
                const c = chars.get(m.id);
                const v = m.state?.v;
                const conds = [...((m.state?.c || []) as string[]).filter((k) => !/Up$/.test(k)), ...Object.entries((m.state?.b || {}) as Record<string, number>).map(([k, n]) => `${statusName(k).split(" ")[0]} ${n > 0 ? "+" : "−"}${Math.abs(n)}`)];
                return (
                  <div key={m.id} className={cn("flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-2xl", t.pc === m.id && "border-emerald-400 ring-2 ring-emerald-400/50", m.acted && "opacity-60")}>
                    {c?.info?.imgurl ? <img src={c.info.imgurl} alt="" className="size-16 shrink-0 rounded-xl object-cover" /> : <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-white/10 text-2xl font-bold">{(c?.name || "?").slice(0, 1)}</span>}
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <b className="truncate">{c?.name}</b>
                      {v?.hp && <Hp cur={v.hp[0]} max={v.hp[1]} />}
                      {conds.length > 0 && <span className="text-base text-rose-200">{conds.map((k) => (/ [+−]\d$/.test(k) ? k : statusName(k))).join(" · ")}</span>}
                    </div>
                  </div>
                );
              })}
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="m-0 text-xl uppercase tracking-wider text-white/60">Adversários</h2>
              {(battle.npcs || []).map((n: any) => {
                const health = n.hp ? healthOf(n.hp[0], n.hp[1]) : n.state;
                return (
                  <div key={n.key} className={cn("flex items-center gap-4 rounded-2xl border border-dashed border-white/15 p-4 text-2xl", t.npc === n.key && n.state !== "down" && "border-solid border-emerald-400 ring-2 ring-emerald-400/50", n.state === "down" && "opacity-50")}>
                    {n.state === "down" && <Skull className="size-7 shrink-0" />}
                    <span className="min-w-0 flex-1 truncate">{n.name}</span>
                    <span className={cn("shrink-0", TONE[health])}>{n.hp ? `${n.hp[0]}/${n.hp[1]}` : HEALTH[n.state as keyof typeof HEALTH]}</span>
                  </div>
                );
              })}
            </section>
          </main>
        )}

        {battle?.board && (
          <section className="lg:col-span-full">
            <h2 className="m-0 mb-3 text-xl uppercase tracking-wider text-white/60">Mapa</h2>
            <BattleBoard tv tok={battle.board.tok} img={battle.board.img} pins={battle.board.pins} tokens={zoneTokens(battle, chars)} bg={battle.board.bg === "combat" ? battle.bg : battle.board.bg === "url" ? battle.board.url : undefined} />
          </section>
        )}

        {battle?.zones?.length > 0 && (
          <section className="lg:col-span-full">
            <h2 className="m-0 mb-3 text-xl uppercase tracking-wider text-white/60">Zonas</h2>
            <ZonesBoard zones={battle.zones} tokens={zoneTokens(battle, chars)} tv />
          </section>
        )}

        {shown && (
          <aside className="flex flex-col items-center gap-4 rounded-3xl bg-white/5 p-6 text-center">
            {shown.title && <h2 className="m-0 text-3xl font-bold">{shown.title}</h2>}
            {shown.image && <img src={shown.image} alt={shown.title || "Imagem mostrada pelo mestre"} className="max-h-[70vh] max-w-full rounded-2xl object-contain" />}
            {shown.text && <p className="m-0 max-w-[60ch] whitespace-pre-wrap text-2xl leading-relaxed">{shown.text}</p>}
          </aside>
        )}

        {!battle && !shown && (
          <div className="grid place-items-center text-center text-2xl text-white/50">
            <p className="m-0 flex flex-col items-center gap-3"><Hourglass className="size-10" /> Quando o mestre abrir um combate ou mostrar algo à mesa, aparece aqui.</p>
          </div>
        )}
      </div>

      {clocks.length > 0 && (
        <footer className="flex flex-wrap gap-4">
          {clocks.map((c) => (
            <div key={c.id} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 text-xl">
              <span>{c.name}</span>
              <span className="flex gap-1" aria-label={`${c.filled} de ${c.sections}`}>
                {Array.from({ length: c.sections }, (_, i) => (
                  <span key={i} className={cn("size-4 rounded-full border border-white/40", i < c.filled && "border-amber-300 bg-amber-300")} />
                ))}
              </span>
            </div>
          ))}
        </footer>
      )}
    </div>
  );
}
