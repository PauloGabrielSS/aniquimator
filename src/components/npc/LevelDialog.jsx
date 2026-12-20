import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, CopyPlus, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { LEVELS, NPC_ATTRS, canStep, diceSteps, freePoints, levelNpc, levelNumbers, suggestPicks } from "../../libs/npcLevel";
import { phaseCount } from "../../libs/npcPhases";
import { NativeSelect } from "./forms/NpcBasicsForm";

const points = (n) => `${Math.abs(n).toLocaleString("pt-BR")} ${Math.abs(n) === 1 ? "ponto" : "pontos"} de habilidade`;

/** Cópia do NPC em outro nível, com a comparação antes de criar. */
export default function LevelDialog({ npc, open, onClose, onCreate }) {
  const from = Number(npc.lvl) || 5;
  const [to, setTo] = useState(from);
  const [picks, setPicks] = useState([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const choose = (lvl) => {
    setTo(lvl);
    setPicks(suggestPicks(npc.attributes, diceSteps(from, lvl)));
  };
  useEffect(() => {
    if (!open) return;
    setName(npc.name || "");
    setBusy(false);
    choose(LEVELS.find((l) => l > from) || LEVELS[LEVELS.length - 2]);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const base = useMemo(() => ({ ...npc, lvl: from }), [npc, from]);
  const next = useMemo(() => levelNpc(base, to, picks), [base, to, picks]);
  const before = levelNumbers(base);
  const after = levelNumbers(next);
  const up = to > from;
  const free = freePoints(next);
  const missing = Math.abs(diceSteps(from, to)) - picks.length;
  const create = async () => {
    setBusy(true);
    const ok = await onCreate({ ...next, name: name.trim() || npc.name });
    if (!ok) setBusy(false);
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Criar em outro nível</DialogTitle>
          <DialogDescription>Faz uma cópia com os números do nível novo. O original não muda.</DialogDescription>
        </DialogHeader>
        <div role="group" aria-label="Nível novo" className="grid grid-cols-6 gap-1.5">
          {LEVELS.map((l) => <button key={l} type="button" aria-pressed={l === to} disabled={l === from} onClick={() => choose(l)} className={cn("min-h-10 rounded-lg border text-sm font-semibold tabular-nums", l === to ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50", l === from && "opacity-50")}>{l}</button>)}
        </div>
        <label className="block space-y-1 text-sm font-medium">Nome da cópia<Input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></label>
        {picks.map((p, i) => {
          const so = levelNpc({ ...base, forms: [] }, to, picks.filter((_, j) => j !== i)).attributes;
          return (
            <label key={i} className="block space-y-1 text-sm font-medium">{up ? "Atributo que sobe um dado" : "Atributo que desce um dado"}
              <NativeSelect value={p} onChange={(k) => setPicks((v) => v.map((x, j) => (j === i ? k : x)))}>
                {NPC_ATTRS.filter(([k]) => k === p || canStep(so[k], up)).map(([k, label]) => <option key={k} value={k}>{label} (d{so[k]} → d{so[k] + (up ? 2 : -2)})</option>)}
              </NativeSelect>
            </label>
          );
        })}
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="text-xs text-muted-foreground"><th className="py-1 text-left font-medium"><span className="sr-only">Número</span></th><th className="py-1 text-right font-medium">Nível {from}</th><th aria-hidden="true" /><th className="py-1 text-right font-medium">Nível {to}</th></tr></thead>
          <tbody>
            {after.map(([label, v], i) => {
              const was = before[i]?.[1];
              return (
                <tr key={label} className="border-t">
                  <th scope="row" className="py-1.5 text-left font-normal">{label}</th>
                  <td className="text-right text-muted-foreground">{was}</td>
                  <td className="w-8 text-center">{was !== v && <ArrowRight className="inline size-3.5 text-muted-foreground" aria-hidden="true" />}</td>
                  <td className={cn("text-right", was !== v && "font-bold text-primary")}>{v}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {(free !== 0 || missing > 0) && (
          <p className="m-0 flex gap-2 rounded-xl bg-amber-500/10 p-3 text-sm">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300" />
            <span>
              {free > 0 && `A cópia fica com ${points(free)} para gastar no editor.`}
              {free < 0 && `A cópia passa do limite em ${points(free)}: tire algo no editor.`}
              {missing > 0 && " Os atributos já estão no limite do dado."}
            </span>
          </p>
        )}
        {phaseCount(npc) > 1 && <p className="m-0 text-xs text-muted-foreground">As outras fases mudam na mesma medida.</p>}
        <DialogFooter>
          <Button disabled={busy || to === from} onClick={create}><CopyPlus /> {busy ? "Criando…" : `Criar no nível ${to}`}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
