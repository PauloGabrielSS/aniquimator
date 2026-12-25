import React, { useState } from "react";
import { Gauge } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { encounterDifficulty } from "../../libs/combat";
import { Stepper } from "../npc/forms/NpcBasicsForm";

const COLOR = ["bg-sky-500", "bg-emerald-500", "bg-amber-500", "bg-orange-500", "bg-rose-600"];
const TONE = { low: "text-muted-foreground", ok: "text-emerald-700 dark:text-emerald-300", high: "text-amber-700 dark:text-amber-300", max: "text-rose-700 dark:text-rose-300" };

/** Dificuldade do encontro. `pcs`: níveis dos personagens na luta (vazio = pergunta). */
export default function DifficultyMeter({ npcs, allies = [], pcs = [] }) {
  const [count, setCount] = useState(4);
  const [level, setLevel] = useState(5);
  const known = pcs.length > 0;
  const n = known ? pcs.length : count;
  const lvl = known ? Math.max(...pcs) : level;
  const d = encounterDifficulty(npcs, n, lvl, allies);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" title="Dificuldade do encontro" className="inline-flex min-h-7 items-center gap-1.5 rounded-md border px-1.5 text-[0.6875rem] font-semibold hover:bg-muted">
          <Gauge className="size-3 text-muted-foreground" /> {d.label}
          <span className={cn("size-2 rounded-full", COLOR[d.step])} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="tw w-80 max-w-[94vw] p-3 text-sm">
        <p className="m-0 font-semibold">{d.label}</p>
        <p className="m-0 text-xs text-muted-foreground first-letter:uppercase">{d.hint}.</p>
        <div className="my-2.5 grid grid-cols-5 gap-1" aria-hidden="true">{COLOR.map((c, i) => <span key={c} className={cn("h-2 rounded-full", i <= d.step ? c : "bg-muted")} />)}</div>
        <p className="m-0 text-xs">
          Os adversários valem <b>{d.soldiers} {d.soldiers === 1 ? "soldado" : "soldados"}</b> contra <b>{n} {n === 1 ? "personagem" : "personagens"}</b>
          {d.help > 0 && <> e aliados que valem <b>{d.help}</b></>}. Grupo de nível <b>{lvl}</b>.
          {d.weighted !== d.soldiers && <> Pelo nível, os adversários contam como <b>{String(d.weighted).replace(".", ",")}</b>.</>}
        </p>
        <p className="m-0 mt-1 text-xs text-muted-foreground">Soldado vale 1, elite 2 e campeão o número de soldados que substitui. Lados iguais dão um combate Normal; cada soldado a mais ou a menos muda um passo (Livro Básico, p. 293-295). O peso do nível é uma estimativa do Aniquimator: abaixo do grupo conta metade (um quarto se 10 ou mais abaixo); 6 a 10 acima, 1,5; mais de 10 acima, o dobro.</p>
        {!known && (
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            <label className="flex flex-col gap-1">Personagens<Stepper label="personagens" value={count} min={1} max={10} onChange={setCount} /></label>
            <label className="flex flex-col gap-1">Maior nível<Stepper label="maior nível" value={level} min={5} max={50} onChange={setLevel} /></label>
          </div>
        )}
        <ul className="m-0 mt-2.5 flex flex-col gap-1 border-t p-0 pt-2 text-xs">
          {d.kinds.map((k) => (
            <li key={k.id} className="flex list-none items-baseline gap-2">
              <span className="min-w-0 flex-1 break-words">{k.count > 1 ? `${k.count}× ` : ""}{k.name} <span className="text-muted-foreground">Nv {k.lvl}{k.soldiers > 1 ? `, vale ${k.soldiers}` : ""}</span></span>
              <span className={cn("shrink-0 text-right", TONE[k.tone])}>{k.text}</span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
