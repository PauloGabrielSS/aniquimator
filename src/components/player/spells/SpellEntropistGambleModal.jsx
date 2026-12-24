import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Dices, Plus, Trash2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { FaceStrip, gambleTone } from "./SpellEntropistGamble";
import { Stepper } from "../../npc/forms/NpcBasicsForm";

const ATTRS = [
  ["dexterity", "DES"],
  ["insight", "AST"],
  ["might", "VIG"],
  ["will", "VON"],
];
/** Atalho para o efeito extra: um tipo de dano por face do d6. */
const DAMAGE_SECOND = ["Wind", "Bolt", "Dark", "Earth", "Fire", "Poison"];
const FACES = Array.from({ length: 12 }, (_, i) => i + 1);

const blankSecond = () => Array.from({ length: 6 }, (_, i) => ({ dieValue: i + 1, effect: "" }));

/** Problemas da tabela (mesmas regras de antes): faixas cobrem 1–12 sem sobrepor, tudo preenchido. */
function validate(targets) {
  if (targets.length < 2) return "Crie pelo menos duas faixas de resultado.";
  const count = Array(13).fill(0);
  targets.forEach((r) => {
    for (let f = r.rangeFrom; f <= r.rangeTo; f++) if (f >= 1 && f <= 12) count[f]++;
  });
  const over = FACES.filter((f) => count[f] > 1);
  const gaps = FACES.filter((f) => count[f] === 0);
  if (targets.some((r) => !r.rangeFrom || !r.rangeTo || r.rangeFrom > r.rangeTo)) return "Alguma faixa tem início maior que o fim.";
  if (over.length) return `As faces ${over.join(", ")} estão em mais de uma faixa.`;
  if (gaps.length) return `Faltam as faces ${gaps.join(", ")}.`;
  if (targets.some((r) => !String(r.effect || "").trim())) return "Toda faixa precisa de um efeito.";
  for (const r of targets.filter((x) => x.secondRoll)) {
    const vals = new Set((r.secondEffects || []).map((e) => e.dieValue));
    if (vals.size !== 6 || [1, 2, 3, 4, 5, 6].some((v) => !vals.has(v))) return "O efeito extra precisa das 6 faces do d6.";
    if ((r.secondEffects || []).some((e) => !String(e.effect || "").trim())) return "Preencha todos os efeitos extras (d6).";
  }
  return "";
}

/** Próxima faixa livre (começa na primeira face sem efeito). */
function nextFree(targets) {
  const used = new Set();
  targets.forEach((r) => {
    for (let f = r.rangeFrom; f <= r.rangeTo; f++) used.add(f);
  });
  const from = FACES.find((f) => !used.has(f)) || 12;
  let to = from;
  while (to < 12 && !used.has(to + 1)) to++;
  return { rangeFrom: from, rangeTo: to, effect: "", secondRoll: false, secondEffects: [] };
}

function FaceSelect({ value, onChange, label }) {
  return (
    <select
      aria-label={label}
      value={value || ""}
      onChange={(e) => onChange(parseInt(e.target.value, 10))}
      className="h-8 w-14 rounded-md border bg-background px-1 text-center text-sm font-bold tabular-nums outline-none focus:border-primary"
    >
      {FACES.map((f) => (
        <option key={f} value={f}>
          {f}
        </option>
      ))}
    </select>
  );
}

/** Editor da Aposta do Entropista. */
export default function SpellEntropistGambleModal({ open, onClose, onSave, onDelete, gamble }) {
  const { t } = useTranslate();
  const [g, setG] = useState(gamble || {});
  const [targets, setTargets] = useState(gamble?.targets || []);
  const [askDelete, setAskDelete] = useState(false);

  useEffect(() => {
    if (open && gamble) {
      setG(gamble);
      setTargets((gamble.targets || []).map((r) => ({ ...r, secondEffects: r.secondEffects || [] })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const error = useMemo(() => validate(targets), [targets]);
  const set = (k, v) => setG((p) => ({ ...p, [k]: v }));
  const patchT = (i, data) => setTargets((list) => list.map((r, j) => (j === i ? { ...r, ...data } : r)));
  const patchSecond = (i, die, effect) =>
    setTargets((list) =>
      list.map((r, j) =>
        j === i ? { ...r, secondEffects: (r.secondEffects?.length ? r.secondEffects : blankSecond()).map((e) => (e.dieValue === die ? { ...e, effect } : e)) } : r
      )
    );

  const save = () => {
    if (error) return;
    const sorted = [...targets].sort((a, b) => a.rangeFrom - b.rangeFrom);
    onSave(g.index, { ...g, targets: sorted });
  };

  const sortedIdx = useMemo(() => {
    // cor de cada faixa segue a ordem por face, igual à tabela da ficha
    const order = targets.map((r, i) => [r.rangeFrom || 0, i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
    const pos = {};
    order.forEach((i, k) => (pos[i] = k));
    return pos;
  }, [targets]);

  return (
    <>
      <Dialog open={!!open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="tw flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
          <DialogHeader className="border-b px-5 py-4">
            <DialogTitle className="flex items-center gap-2">
              <Dices className="size-5 text-purple-500" /> Aposta do Entropista
            </DialogTitle>
            <DialogDescription>Monte a tabela: cada face do dado (1 a 12) leva a um efeito. Ao lançar, rola-se os dados e escolhe-se um resultado.</DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <label className="grid min-w-0 gap-1 text-xs font-medium text-muted-foreground">
                Nome
                <Input value={g.spellName || ""} onChange={(e) => set("spellName", e.target.value)} placeholder="Aposta" />
              </label>
              <div className="grid gap-1 text-xs font-medium text-muted-foreground">
                Atributo do dado
                <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                  {ATTRS.map(([k, l]) => (
                    <button key={k} type="button" onClick={() => set("attr", k)} className={cn("rounded-md px-2.5 py-1 text-xs font-semibold", g.attr === k ? "bg-background text-foreground shadow-sm" : "hover:text-foreground")}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                PM por dado
                <Stepper value={Number(g.mp) || 0} onChange={(v) => set("mp", v)} min={0} max={999} step={5} label="PM por dado" />
              </label>
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Máximo de dados
                <Stepper value={Number(g.maxTargets) || 1} onChange={(v) => set("maxTargets", v)} min={1} max={10} label="Máximo de dados" />
              </label>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 text-sm">
                <Switch checked={g.showInPlayerSheet !== false} onCheckedChange={(v) => set("showInPlayerSheet", v)} /> Mostrar na ficha
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 text-sm">
                <Switch checked={!!g.isMagisphere} onCheckedChange={(v) => set("isMagisphere", v)} /> É uma magisfera
              </label>
            </div>

            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">Faces do dado</h4>
                <span className={cn("flex items-center gap-1 text-xs", error ? "text-amber-700 dark:text-amber-400" : "text-emerald-700 dark:text-emerald-400")}>
                  {error ? <AlertTriangle className="size-3.5" /> : <CheckCircle2 className="size-3.5" />}
                  {error || "Tabela completa"}
                </span>
              </div>
              <FaceStrip targets={targets} />
            </section>

            <section className="space-y-2">
              <h4 className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">Resultados</h4>
              {targets.map((r, i) => {
                const tone = gambleTone(sortedIdx[i] ?? i);
                const second = r.secondEffects?.length ? r.secondEffects : blankSecond();
                return (
                  <div key={i} className={cn("space-y-2 rounded-xl border p-3", tone.soft)}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cn("size-3 rounded-full", tone.bg)} />
                      <span className="text-xs font-semibold text-muted-foreground">Faces</span>
                      <FaceSelect label="De" value={r.rangeFrom} onChange={(v) => patchT(i, { rangeFrom: v, rangeTo: Math.max(v, r.rangeTo || v) })} />
                      <span className="text-muted-foreground">a</span>
                      <FaceSelect label="Até" value={r.rangeTo} onChange={(v) => patchT(i, { rangeTo: v, rangeFrom: Math.min(v, r.rangeFrom || v) })} />
                      <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-xs text-foreground">
                        <Switch checked={!!r.secondRoll} onCheckedChange={(v) => patchT(i, { secondRoll: v, secondEffects: v ? second : [] })} /> Efeito extra (d6)
                      </label>
                      <button type="button" onClick={() => setTargets((l) => l.filter((_, j) => j !== i))} className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-background hover:text-red-500" aria-label="Remover faixa">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <Textarea rows={2} value={r.effect || ""} onChange={(e) => patchT(i, { effect: e.target.value })} placeholder="O que acontece com esse resultado" className="min-h-14 bg-background text-sm [field-sizing:fixed]" />
                    {r.secondRoll && (
                      <div className="space-y-1.5 rounded-lg border bg-background/70 p-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold">Rola-se 1d6</span>
                          <button type="button" onClick={() => DAMAGE_SECOND.forEach((d, k) => patchSecond(i, k + 1, d))} className="flex items-center gap-1 text-xs text-primary hover:underline">
                            <Wand2 className="size-3.5" /> Preencher com tipos de dano
                          </button>
                        </div>
                        <div className="grid gap-1.5 sm:grid-cols-2">
                          {second.map((e) => (
                            <label key={e.dieValue} className="flex items-center gap-1.5">
                              <span className="grid size-7 shrink-0 place-items-center rounded-md bg-muted text-xs font-bold tabular-nums">{e.dieValue}</span>
                              <Input value={t(e.effect || "")} onChange={(ev) => patchSecond(i, e.dieValue, ev.target.value)} className="h-8 text-sm" />
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              <Button variant="outline" className="w-full border-dashed" onClick={() => setTargets((l) => [...l, nextFree(l)])} disabled={targets.length >= 12}>
                <Plus /> Adicionar faixa
              </Button>
            </section>
          </div>

          <DialogFooter className="flex-row items-center gap-2 border-t px-5 py-3">
            {onDelete && g.index != null && (
              <Button variant="ghost" className="mr-auto text-muted-foreground hover:text-red-500" onClick={() => setAskDelete(true)}>
                <Trash2 /> Excluir
              </Button>
            )}
            <Button variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={!!error}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={askDelete} onOpenChange={setAskDelete}>
        <AlertDialogContent className="tw">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {g.spellName || "a Aposta"}?</AlertDialogTitle>
            <AlertDialogDescription>O feitiço sai da ficha. Dá para desfazer logo em seguida.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 text-white hover:bg-red-700" onClick={() => onDelete(g.index)}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
