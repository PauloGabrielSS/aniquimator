import React, { useEffect, useState } from "react";
import { Plus, Sword, Wand2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { attrShort } from "../../libs/combat";
import { npcAttacks } from "../../libs/npcAttacks";
import { npcSpells } from "../../libs/npcSpells";
import { useTranslate } from "../../translation/translate";
import { Segmented } from "../player/equipment/GearEditor";
import { SearchBox, norm } from "../player/informations/QuirkPicker";
import { TypeIcon } from "../player/stats/types";
import { Markdown } from "@/components/shell/MarkdownField";
import { typeLabel } from "@/libs/damageTypes";

const LISTS = { spell: npcSpells, basic: npcAttacks };
/** "20 PM", ou "10 PM por alvo" quando aceita vários (em alvo especial o custo é um só). */
const cost = (x) => `${x.mp} PM${x.maxTargets > 1 ? " por alvo" : ""}`;
const Chip = ({ children }) => <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-xs">{children}</span>;

/** Magias e ataques prontos para NPCs. Sem `onSave`, serve só para consulta. */
export default function EditCompendiumModal({ open, onClose, typeName = "spell", onSave }) {
  const { t } = useTranslate();
  const [kind, setKind] = useState(typeName);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState(null);
  useEffect(() => {
    if (!open) return;
    setKind(typeName);
    setQ("");
    setPicked(null);
  }, [open, typeName]);
  const list = LISTS[kind].filter((x) => !q.trim() || norm(`${x.name} ${x.category || ""}`).includes(norm(q)));
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex h-[85vh] flex-col gap-3 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Compêndio</DialogTitle>
          <DialogDescription>{onSave ? "Toque em um item para ler e copiar para o NPC." : "Toque em um item para ler."}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented value={kind} onChange={(v) => { setKind(v); setPicked(null); }} options={[["spell", "Magias"], ["basic", "Ataques básicos"]]} />
          <div className="min-w-40 flex-1"><SearchBox value={q} onChange={setQ} placeholder="Buscar" /></div>
        </div>
        <ul className="m-0 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-0.5">
          {list.map((x) => {
            const on = picked === x;
            const off = x.type === "offensive";
            const Icon = kind === "basic" ? Sword : off ? Zap : Wand2;
            return (
              <li key={x.name + x.category} className={cn("list-none rounded-xl border", on && "border-primary/60 bg-primary/5")}>
                <button type="button" aria-expanded={on} onClick={() => setPicked(on ? null : x)} className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring">
                  <Icon className={cn("size-4 shrink-0", off ? "text-rose-700 dark:text-rose-400" : "text-primary")} />
                  <span className="min-w-0 flex-1 text-sm font-semibold">{x.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{kind === "spell" ? cost(x) : x.category}</span>
                </button>
                {on && (
                  <div className="flex flex-col gap-2.5 px-3 pb-3">
                    <div className="flex flex-wrap gap-1">
                      {kind === "spell" ? (
                        <>
                          <Chip>{cost(x)}</Chip>
                          <Chip>{x.target}</Chip>
                          <Chip>{x.duration}</Chip>
                        </>
                      ) : (
                        <>
                          <Chip>【{attrShort(x.attr1)} + {attrShort(x.attr2)}】{x.flathit > 0 ? ` +${x.flathit}` : ""}</Chip>
                          <Chip>RA + {5 + (x.flatdmg || 0)} <TypeIcon type={x.type} /> {typeLabel(t, x.type)}</Chip>
                          <Chip>{x.range === "distance" ? "À distância" : "Corpo a corpo"}</Chip>
                          <Chip>{x.hands === 1 ? "Uma mão" : "Duas mãos"}</Chip>
                          {x.martial && <Chip>Marcial</Chip>}
                        </>
                      )}
                    </div>
                    {x.effect && <Markdown>{x.effect}</Markdown>}
                    {onSave && <Button size="sm" className="self-start" onClick={() => onSave(x)}><Plus /> Colocar no NPC</Button>}
                  </div>
                )}
              </li>
            );
          })}
          {!list.length && <li className="list-none py-8 text-center text-sm text-muted-foreground">Nada com esse nome.</li>}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
