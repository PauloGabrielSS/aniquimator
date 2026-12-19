import React, { useEffect, useState } from "react";
import { Check, Music2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { CHANT_KEYS, CHANT_TONES, CUSTOM, chantLimit } from "../../../libs/magichant";
import { DAMAGE_TYPES } from "../../../libs/damageTypes";
import { NativeSelect } from "../../npc/forms/NpcBasicsForm";
import { Segmented } from "../equipment/GearEditor";
import { globalConfirm } from "../../../utility/globalConfirm";
import { KeyCard, ToneCard } from "./chantParts";

const FIELDS = [
  ["type", "Tipo de dano", DAMAGE_TYPES.map((d) => [d.key, d.label])],
  ["status", "Condição", [["Slow", "Lento"], ["Dazed", "Atordoado"], ["Weak", "Fraco"], ["Shaken", "Abalado"], ["Enraged", "Enfurecido"], ["Poisoned", "Envenenado"]]],
  ["attribute", "Atributo", [["DEX", "DES"], ["INS", "AST"], ["MIG", "VIG"], ["WLP", "VON"]]],
  ["recovery", "Recuperação", [["HP", "PV"], ["MP", "PM"]]],
];

/** Escala ou tom criado pela pessoa. */
function Own({ kind, value, onChange, onRemove }) {
  const name = kind === "keys" ? "escala" : "tom";
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-dashed p-3">
      <div className="flex items-center gap-2">
        <Input value={value.customName || ""} maxLength={200} aria-label={`Nome da ${name}`.replace("da tom", "do tom")} placeholder={kind === "keys" ? "Nome da escala" : "Nome do tom"} onChange={(e) => onChange({ customName: e.target.value })} />
        <Button size="icon" variant="ghost" aria-label={`Remover ${value.customName || name}`} onClick={onRemove} className="text-muted-foreground hover:text-destructive"><Trash2 /></Button>
      </div>
      {kind === "keys" ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {FIELDS.map(([f, label, options]) => (
            <label key={f} className="flex flex-col gap-1 text-xs text-muted-foreground">{label}
              <NativeSelect value={value[f] || ""} aria-label={label} onChange={(v) => onChange({ [f]: v })}>
                <option value="">Escolher</option>
                {value[f] && !options.some(([k]) => k === value[f]) && <option value={value[f]}>{value[f]}</option>}
                {options.map(([k, text]) => <option key={k} value={k}>{text}</option>)}
              </NativeSelect>
            </label>
          ))}
        </div>
      ) : (
        <Textarea value={value.effect || ""} maxLength={1500} rows={3} aria-label="Efeito do tom" placeholder="O que acontece com cada alvo?" onChange={(e) => onChange({ effect: e.target.value })} />
      )}
    </div>
  );
}

/** Aprender escalas e tons do Magicanto, criar os próprios e ajustar o que aparece na ficha. */
export default function SpellChantLearnModal({ open, tab: first = "keys", onClose, onSave, onDelete, magichant, player }) {
  const { t } = useTranslate();
  const [tab, setTab] = useState(first);
  const [draft, setDraft] = useState({ keys: [], tones: [] });
  const [show, setShow] = useState(true);
  useEffect(() => {
    if (!open) return;
    setTab(first);
    setDraft({ keys: magichant?.keys || [], tones: magichant?.tones || [] });
    setShow(magichant?.showInPlayerSheet !== false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const list = draft[tab];
  const setList = (fn) => setDraft((d) => ({ ...d, [tab]: fn(d[tab]) }));
  const book = tab === "keys" ? CHANT_KEYS : CHANT_TONES;
  const Card = tab === "keys" ? KeyCard : ToneCard;
  const total = draft.keys.length + draft.tones.length;
  const limit = chantLimit(player);
  const toggle = (x) => setList((l) => (l.some((y) => y.name === x.name) ? l.filter((y) => y.name !== x.name) : [...l, { ...x }]));
  const remove = async () => {
    if (await globalConfirm("Excluir o Magicanto desta classe, com todas as escalas e tons?")) onDelete(magichant.index);
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[90vh] flex-col gap-3 overflow-hidden sm:max-w-4xl" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Music2 className="size-5 text-primary" /> Magicanto</DialogTitle>
          <DialogDescription>O primeiro nível ensina uma escala e um tom; cada nível seguinte, mais uma escala ou um tom. Atlas: Alta Fantasia, p. 149.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Segmented value={tab} onChange={setTab} options={[["keys", `Escalas (${draft.keys.length})`], ["tones", `Tons (${draft.tones.length})`]]} />
          {limit > 0 && <span role="status" className={cn("rounded-lg px-2 py-1 text-xs font-semibold tabular-nums", total > limit ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-muted text-muted-foreground")}>{total} de {limit} aprendidos{total > limit ? ": passou do seu NH em Magicanto" : total < limit ? `, ${limit - total === 1 ? "falta" : "faltam"} ${limit - total}` : ""}</span>}
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm"><Switch checked={show} onCheckedChange={setShow} aria-label="Mostrar na ficha" /> Mostrar na ficha</label>
        </div>
        <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1 pb-1">
          <div className="grid gap-2 sm:grid-cols-2">
            {book.map((x) => {
              const has = list.some((y) => y.name === x.name);
              const props = tab === "keys" ? { scale: x } : { tone: x };
              return (
                <Card
                  key={x.name}
                  {...props}
                  active={has}
                  action={<Button size="sm" variant={has ? "secondary" : "outline"} aria-pressed={has} aria-label={`${has ? "Esquecer" : "Aprender"} ${t(x.name)}`} onClick={() => toggle(x)}>{has ? <><Check /> {tab === "keys" ? "Aprendida" : "Aprendido"}</> : <><Plus /> Aprender</>}</Button>}
                />
              );
            })}
          </div>
          {list.map((x, i) => x.name === CUSTOM && <Own key={i} kind={tab} value={x} onChange={(p) => setList((l) => l.map((y, j) => (j === i ? { ...y, ...p } : y)))} onRemove={() => setList((l) => l.filter((_, j) => j !== i))} />)}
          <Button variant="outline" className="self-start" onClick={() => setList((l) => [...l, tab === "keys" ? { name: CUSTOM, customName: "", type: "", status: "", attribute: "", recovery: "" } : { name: CUSTOM, customName: "", effect: "" }])}><Plus /> {tab === "keys" ? "Criar uma escala" : "Criar um tom"}</Button>
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
          <Button variant="ghost" className="mr-auto text-muted-foreground hover:text-destructive" onClick={remove}><Trash2 /> <span className="max-sm:sr-only">Excluir Magicanto</span></Button>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => onSave(magichant.index, { ...magichant, ...draft, showInPlayerSheet: show })}>Salvar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
