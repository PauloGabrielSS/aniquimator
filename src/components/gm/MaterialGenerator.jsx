import React, { useState } from "react";
import { Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MATERIAL_SOURCES, MATERIAL_TRAITS, MATERIAL_VALUES, randomMaterial } from "../../libs/materials";

export const selectCls = "h-9 min-w-0 rounded-md border bg-background px-2 text-sm outline-none focus:border-primary";

/** Sorteia materiais. `action(material)` desenha o botão de cada resultado. */
export default function MaterialGenerator({ action }) {
  const [source, setSource] = useState("any");
  const [trait, setTrait] = useState("any");
  const [cost, setCost] = useState(500);
  const [list, setList] = useState([]);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <select aria-label="Origem do material" className={selectCls} value={source} onChange={(e) => setSource(e.target.value)}>
          <option value="any">Qualquer origem</option>
          {Object.entries(MATERIAL_SOURCES).map(([k, s]) => <option key={k} value={k}>{s.name}</option>)}
        </select>
        <select aria-label="Natureza do material" className={selectCls} value={trait} onChange={(e) => setTrait(e.target.value)}>
          <option value="any">Qualquer natureza</option>
          {Object.entries(MATERIAL_TRAITS).map(([k, s]) => <option key={k} value={k}>{s.name}</option>)}
        </select>
        <select aria-label="Valor do material" className={selectCls} value={cost} onChange={(e) => setCost(Number(e.target.value))}>
          {MATERIAL_VALUES.map((v) => <option key={v} value={v}>{v} z</option>)}
        </select>
        <Button data-ripple onClick={() => setList([1, 2, 3].map(() => ({ ...randomMaterial(source, trait), cost })))}><Dices /> Sortear três</Button>
      </div>
      {list.length > 0 && (
        <ul className="space-y-1.5">
          {list.map((m, i) => (
            <li key={`${m.name}-${i}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm">
              <span><b>{m.name}</b> <span className="text-xs text-muted-foreground">{m.source} · {m.trait} · {m.cost} z</span></span>
              {action(m)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
