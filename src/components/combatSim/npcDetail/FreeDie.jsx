import React, { useState } from "react";
import { Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const FACES = [4, 6, 8, 10, 12, 20, 100];
const roll = (faces) => 1 + Math.floor(Math.random() * faces);

/** Dado livre do NPC: quantos dados e de quantas faces você quiser, fora dos testes de atributo. */
export default function FreeDie({ name, addLog }) {
  const [faces, setFaces] = useState(20);
  const [count, setCount] = useState(1);
  const [last, setLast] = useState(null); // { label, dice, total }
  const go = () => {
    const f = Math.max(2, Math.min(1000, Math.trunc(Number(faces)) || 2));
    const n = Math.max(1, Math.min(10, Math.trunc(Number(count)) || 1));
    const dice = Array.from({ length: n }, () => roll(f));
    const total = dice.reduce((t, d) => t + d, 0);
    const label = `${n}d${f}`;
    setLast({ label, dice, total, at: Date.now() });
    addLog?.(`${name} rolou ${label}: ${n > 1 ? `${dice.join(" + ")} = ` : ""}${total}`);
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="icon-sm" variant="outline" className="ml-auto shrink-0" aria-label="Rolar um dado livre" title="Rolar um dado livre (faces à sua escolha)">
          <Dices />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" className="tw flex w-72 flex-col gap-3 p-3">
        <p className="m-0 text-sm font-semibold">Dado livre</p>
        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Faces do dado">
          {FACES.map((f) => (
            <button key={f} type="button" role="radio" aria-checked={Number(faces) === f} onClick={() => setFaces(f)} className={cn("min-h-8 min-w-10 rounded-lg border px-2 text-sm font-semibold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring", Number(faces) === f ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50")}>
              d{f}
            </button>
          ))}
        </div>
        <div className="flex items-end gap-2">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Quantos
            <Input type="number" inputMode="numeric" min={1} max={10} value={count} onChange={(e) => setCount(e.target.value)} className="h-9 w-16 tabular-nums" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Faces
            <Input type="number" inputMode="numeric" min={2} max={1000} value={faces} onChange={(e) => setFaces(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} className="h-9 w-20 tabular-nums" />
          </label>
          <Button data-ripple className="flex-1" onClick={go}><Dices /> Rolar</Button>
        </div>
        {last && (
          <div key={last.at} className="flex items-center gap-3 rounded-xl bg-muted/60 px-3 py-2" role="status" aria-live="polite">
            <span className="text-3xl font-bold tabular-nums">{last.total}</span>
            <span className="min-w-0 text-xs text-muted-foreground">
              {last.label}
              {last.dice.length > 1 && <span className="block truncate">{last.dice.join(" + ")}</span>}
            </span>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
