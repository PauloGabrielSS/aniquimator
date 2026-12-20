import React, { useEffect, useRef, useState } from "react";
import { Reorder, useDragControls } from "motion/react";
import { ArrowDown, ArrowUp, Check, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslate } from "../../../translation/translate";
import { orderByOwner, ownerKey, SPELL_PARTS } from "../../../libs/spellCategories";

// Um id por objeto: os itens das listas não têm id próprio.
const ids = new WeakMap();
let nextId = 1;
const idOf = (o) => {
  if (!ids.has(o)) ids.set(o, nextId++);
  return ids.get(o);
};

function Arrows({ name, pos, total, onMove }) {
  return (
    <span className="flex shrink-0 gap-0.5">
      <Button size="icon-sm" variant="ghost" aria-label={`Subir ${name}`} disabled={pos === 0} onClick={() => onMove(pos, pos - 1)}><ArrowUp /></Button>
      <Button size="icon-sm" variant="ghost" aria-label={`Descer ${name}`} disabled={pos === total - 1} onClick={() => onMove(pos, pos + 1)}><ArrowDown /></Button>
    </span>
  );
}

function Row({ item, name, pos, total, onMove, onDrop }) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      className="relative flex select-none items-center gap-1.5 rounded-lg border bg-card px-1.5 py-1"
      whileDrag={{ scale: 1.02, boxShadow: "0 8px 24px rgba(0,0,0,.18)", zIndex: 10 }}
    >
      <button type="button" tabIndex={-1} aria-label={`Arrastar ${name}`} onPointerDown={(e) => controls.start(e)} className="grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted-foreground hover:bg-muted active:cursor-grabbing">
        <GripVertical className="size-4" />
      </button>
      <span className="min-w-0 flex-1 break-words text-sm font-medium">{name}</span>
      <Arrows name={name} pos={pos} total={total} onMove={onMove} />
    </Reorder.Item>
  );
}

/** Lista de uma coisa só (feitiços, símbolos, danças…). `onOrder` recebe os mesmos objetos na ordem nova. */
function OrderList({ label, items, nameOf, onOrder }) {
  const [list, setList] = useState(items);
  const now = useRef(list);
  now.current = list;
  useEffect(() => setList(items), [items.map(idOf).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const apply = (next) => {
    setList(next);
    onOrder(next);
  };
  const move = (from, to) => {
    const next = [...list];
    next.splice(to, 0, next.splice(from, 1)[0]);
    apply(next);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-xs font-medium text-muted-foreground">{label}</p>
        <Button size="xs" variant="ghost" onClick={() => apply([...list].sort((a, b) => nameOf(a).localeCompare(nameOf(b), "pt-BR")))}>A–Z</Button>
      </div>
      <Reorder.Group axis="y" values={list} onReorder={setList} className="m-0 flex list-none flex-col gap-1 p-0">
        {list.map((item, pos) => (
          <Row key={idOf(item)} item={item} name={nameOf(item)} pos={pos} total={list.length} onMove={move} onDrop={() => onOrder(now.current)} />
        ))}
      </Reorder.Group>
    </div>
  );
}

const isObj = (x) => x && typeof x === "object";
const sameItems = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

/** O que dá para mudar de lugar numa classe: feitiços do mesmo tipo e as partes de cada um. */
export const movableIn = (cls, labels) => {
  const spells = (cls.spells || []).filter(isObj);
  const byType = [...new Set(spells.map((s) => s.spellType))]
    .map((type) => ({ id: type, type, label: labels[type] || type, items: spells.filter((s) => s.spellType === type) }));
  const parts = spells.flatMap((s) =>
    Object.entries(SPELL_PARTS).map(([field, label]) => ({ id: `${idOf(s)}-${field}`, spell: s, field, label, items: Array.isArray(s[field]) ? s[field].filter(isObj) : [] }))
  );
  return [...byType, ...parts].filter((g) => g.items.length > 1);
};

/**
 * Escolher a ordem dos feitiços, das partes deles e dos cartões de cada classe.
 * `player` e `setPlayer`: com as categorias próprias entre as classes; `setSheet`: a ficha.
 */
export default function OrganizeSpells({ player, setPlayer, setSheet, labels, onDone }) {
  const { t } = useTranslate();
  const nameOf = (x) => t(x.customName || x.name || x.spellName || "") || "Sem nome";
  const owners = orderByOwner(player, player.classes.filter((c) => c.spells?.length));

  const patch = (cls, fn) => setPlayer((p) => ({ ...p, classes: p.classes.map((c) => (ownerKey(c) === ownerKey(cls) ? fn(c) : c)) }));
  // A ficha pode ter mudado com a lista aberta: só vale se os itens ainda são os mesmos.
  const order = (cls, g) => (next) =>
    patch(cls, (c) => {
      if (g.type) {
        if (!sameItems(next, c.spells.filter((s) => s?.spellType === g.type))) return c;
        let i = 0;
        return { ...c, spellsOrdered: true, spells: c.spells.map((s) => (s?.spellType === g.type ? next[i++] : s)) };
      }
      return { ...c, spells: c.spells.map((s) => (s === g.spell && sameItems(next, s[g.field]) ? { ...s, [g.field]: next } : s)) };
    });
  const moveOwner = (from, to) => {
    const keys = owners.map(ownerKey);
    keys.splice(to, 0, keys.splice(from, 1)[0]);
    setSheet((p) => ({ ...p, spellOrder: keys }));
  };

  return (
    <section aria-label="Organizar feitiços" className="flex flex-col gap-3 rounded-2xl border border-primary/40 bg-primary/5 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1 basis-48">
          <p className="m-0 text-sm font-semibold">Organizar feitiços</p>
          <p className="m-0 text-xs text-muted-foreground">Arraste pela alça ou use as setas. A ordem fica salva e vale também na ficha.</p>
        </div>
        <Button size="sm" onClick={onDone}><Check /> Concluir</Button>
      </div>
      <div className="grid items-start gap-3 md:grid-cols-2">
        {owners.map((cls, pos) => {
          const groups = movableIn(cls, labels);
          return (
            <div key={ownerKey(cls)} className="flex flex-col gap-2.5 rounded-xl border bg-background/60 p-3">
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 break-words text-sm font-semibold">{t(cls.name)}</span>
                {owners.length > 1 && <Arrows name={`o cartão de ${t(cls.name)}`} pos={pos} total={owners.length} onMove={moveOwner} />}
              </div>
              {groups.map((g) => <OrderList key={g.id} label={g.label} items={g.items} nameOf={nameOf} onOrder={order(cls, g)} />)}
              {!groups.length && <p className="m-0 text-xs text-muted-foreground">Só um item: nada para reordenar aqui.</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
