import React, { useEffect, useState } from "react";
import RollVerdict from "@/components/shell/RollVerdict";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/motionPref";
import { EyeOff, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { evalRoll } from "../../libs/rolls";
import OpportunityButton from "../player/playerSheet/Opportunity";
import { Die } from "./RollBuilder";

export const toMs = (t) => (t?.toMillis ? t.toMillis() : t?.toDate ? t.toDate().getTime() : t ? new Date(t).getTime() : Date.now());
const signed = (n) => (n < 0 ? ` − ${-n}` : ` + ${n}`);

function when(ms, now) {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 45) return "agora";
  if (s < 3600) return `há ${Math.max(1, Math.round(s / 60))} min`;
  const d = new Date(ms);
  const time = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return new Date(now).toDateString() === d.toDateString() ? `hoje, ${time}` : `${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}, ${time}`;
}

/** Uma rolagem da sala. `big` é a mais recente; o dono toca nos dados para rolar de novo. */
export default function RollCard({ roll, index, mine, big, now, onReroll, onRemove }) {
  const reduce = useReducedMotion();
  const last = roll.attempts[roll.attempts.length - 1];
  const r = evalRoll(roll);
  const lastMs = toMs(last.timestamp);
  const [pick, setPick] = useState([]);
  const [faces, setFaces] = useState(null); // números girando
  useEffect(() => {
    setPick([]);
    if (reduce || Date.now() - lastMs > 4000) return undefined;
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      if (n > 8) {
        window.clearInterval(id);
        setFaces(null);
      } else setFaces(roll.dice.map((d) => Math.floor(Math.random() * Number(d.slice(1))) + 1));
    }, 55);
    return () => {
      window.clearInterval(id);
      setFaces(null);
    };
  }, [roll.id, roll.attempts.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const spinning = !!faces;
  const tone = spinning ? null : r.crit ? "crit" : r.fumble ? "fumble" : null;
  const toggle = (i) => setPick((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
  return (
    <motion.li
      layout={reduce ? false : "position"}
      layoutDependency={index}
      initial={reduce ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("rounded-2xl border bg-card p-3", big && "p-4", tone === "crit" && "border-amber-500/60 bg-amber-500/10", tone === "fumble" && "border-rose-500/60 bg-rose-500/10", roll.secret && "border-dashed")}
    >
      <div className="flex items-start gap-2">
        <p className="m-0 min-w-0 flex-1 break-words text-sm">
          <b>{roll.username || "Sem nome"}</b>
          {roll.label && <span className="text-muted-foreground"> · {roll.label}</span>}
        </p>
        {roll.secret && <EyeOff className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-label="Rolagem secreta" />}
        <span className="shrink-0 text-xs leading-5 text-muted-foreground" title={new Date(lastMs).toLocaleString("pt-BR")}>{when(lastMs, now)}</span>
        {mine && <Button size="icon-sm" variant="ghost" className="-mr-1 -mt-1.5" aria-label="Apagar esta rolagem" onClick={() => onRemove(roll)}><Trash2 className="text-muted-foreground" /></Button>}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-start gap-1.5">
          {r.values.map((v, i) => {
            const size = Number(roll.dice[i].slice(1));
            const face = <Die skin={roll.skin} size={size} value={spinning ? faces[i] : v} tone={tone || (!spinning && r.test && v === r.high ? "high" : null)} className={big ? "size-16 text-2xl" : "size-11 text-base"} />;
            const under = <span className="block text-center text-[0.625rem] font-semibold text-muted-foreground">{roll.attrs?.[i] ? `${roll.attrs[i]} ` : ""}{roll.dice[i]}</span>;
            return mine ? (
              <button key={i} type="button" aria-pressed={pick.includes(i)} title="Escolher para rolar de novo" aria-label={`${roll.dice[i]}: ${v}. Escolher para rolar de novo`} onClick={() => toggle(i)} className={cn("rounded-xl p-0.5 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring", pick.includes(i) && "bg-amber-500/20 ring-2 ring-amber-500")}>
                {face}{under}
              </button>
            ) : <span key={i} className="p-0.5">{face}{under}</span>;
          })}
        </div>
        <div className={cn("ml-auto flex items-center gap-3 text-right transition-opacity", spinning && "opacity-0")} aria-hidden={spinning}>
          {r.test && <p className="m-0"><span className="block text-[0.6875rem] text-muted-foreground">RA</span><b className={cn("tabular-nums", big ? "text-2xl" : "text-lg")}>{r.high}</b></p>}
          <p className="m-0" role={big ? "status" : undefined}>
            <span className="block text-[0.6875rem] tabular-nums text-muted-foreground">{r.values.length <= 6 ? r.values.join(" + ") : `${r.values.length} dados`}{r.mod ? signed(r.mod) : ""}</span>
            <b className={cn("leading-none tabular-nums", big ? "text-4xl" : "text-2xl")}>{r.total}</b>
          </p>
        </div>
      </div>
      {!spinning && (r.crit || r.fumble || r.dl > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold">
          {big && <RollVerdict crit={r.crit} fumble={r.fumble} live={Date.now() - lastMs < 4000} feel={mine} className="w-full"><OpportunityButton fail={r.fumble} /></RollVerdict>}
          {!big && r.crit && <span className="text-amber-700 dark:text-amber-300">Sucesso crítico</span>}
          {!big && r.fumble && <span className="text-rose-700 dark:text-rose-300">Falha crítica</span>}
          {r.dl > 0 && !r.crit && !r.fumble && <span className={r.success ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}>{r.success ? "Passou" : "Não passou"} na ND {r.dl}</span>}
          {r.dl > 0 && (r.crit || r.fumble) && <span className="font-normal text-muted-foreground">ND {r.dl}</span>}
        </div>
      )}
      {mine && pick.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button data-ripple size="sm" variant="outline" onClick={() => onReroll(roll, pick)}><RotateCcw /> Rolar de novo {pick.length === 1 ? roll.dice[pick[0]] : `${pick.length} dados`}</Button>
          <Button size="sm" variant="ghost" onClick={() => setPick([])}>Cancelar</Button>
        </div>
      )}
      {roll.attempts.length > 1 && (
        <p className="m-0 mt-2 text-xs text-muted-foreground">Antes de rolar de novo: {roll.attempts.slice(0, -1).map((a) => `${evalRoll(roll, a.attempt).total} (${a.attempt.join(" + ")})`).join(", ")}</p>
      )}
    </motion.li>
  );
}
