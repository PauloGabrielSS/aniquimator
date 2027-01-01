import useDerived from "@/hooks/useDerived";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSheetJump } from "@/lib/sheetJump";
import { useCardArt } from "@/components/shell/CardArt";
import { removeAt } from "@/lib/undoRemove";
import { Reorder, useDragControls } from "motion/react";
import {
  ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronDown, ChevronsUpDown, GripVertical, LayoutGrid, List, Coins, Crosshair, Gem, Gift, Hand, Minus, Package, Pencil, Plus, Send, Search, Shield, ShieldHalf, Shirt, Sparkles, Sword, Swords, Trash2, Upload, Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import MarkdownField, { Markdown } from "../../shell/MarkdownField";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useGroupAllies } from "../playerSheet/AllyPicker";
import { GiveItemDialog, GiveZenitDialog, OffersPanel } from "./Transfers";
import { cn } from "@/lib/utils";
import { auth } from "../../../firebase";
import { useAuthState } from "@local-db/hooks-auth";
import { useTranslate } from "../../../translation/translate";
import { attrShort, normalizeCustom } from "../../../libs/playerEquipment";
import { weaponIcon } from "../../../libs/weaponIcons";
import { customDefense } from "../../../libs/customWeaponForm";
import DamageAura from "./DamageAura";
import useTurnedOn from "../../../hooks/useTurnedOn";
import DragGallery from "./DragGallery";
import RareItemPicker from "./RareItemPicker";
import { equipDiff } from "../../../libs/equipCompare";
import { TypeIcon } from "../stats/types";
import { damageType } from "../../../libs/damageTypes";
import { playSfx } from "@/lib/sfx";
import { flyGear } from "@/lib/moves";

export const KINDS = {
  weapon: { label: "Arma", plural: "Armas", icon: Sword, list: "weapons" },
  custom: { label: "Arma personalizada", plural: "Personalizadas", icon: Wrench, list: "customWeapons" },
  armor: { label: "Armadura", plural: "Armaduras", icon: Shirt, list: "armor" },
  shield: { label: "Escudo", plural: "Escudos", icon: ShieldHalf, list: "shields" },
  accessory: { label: "Acessório", plural: "Acessórios", icon: Gem, list: "accessories" },
  item: { label: "Item", plural: "Itens", icon: Package, list: "items" },
};
const FILTERS = [
  { id: "all", label: "Tudo" },
  { id: "weapons", label: "Armas", kinds: ["weapon", "custom"] },
  { id: "armor", label: "Armaduras", kinds: ["armor"] },
  { id: "shield", label: "Escudos", kinds: ["shield"] },
  { id: "accessory", label: "Acessórios", kinds: ["accessory"] },
  { id: "items", label: "Itens", kinds: ["item"] },
];

const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `${n}` : "");
const plain = (s) => String(s || "").replace(/[*_>#`]/g, "").replace(/\s+/g, " ").trim();

/** Modo de exibição do equipamento (galeria ou lista), lembrado no aparelho. */
const VIEW_KEY = "aniq.equipView";
const readView = () => {
  try {
    return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
};
const saveView = (v) => {
  try {
    localStorage.setItem(VIEW_KEY, v);
  } catch {
    /* sem armazenamento */
  }
};

/** Projetos e materiais só aparecem para quem tem uma classe que trabalha com eles (Inventor, Gourmet). */
export const PROJECT_CLASSES = ["Tinkerer", "Gourmet"];
export const projectsAllowed = (player) => (player?.classes || []).some((c) => PROJECT_CLASSES.includes(c.name));

export function handsOf(kind, item) {
  if (kind === "custom") return normalizeCustom(item).hands;
  if (kind === "weapon") return Number(item.hands) || 1;
  if (kind === "shield") return 1;
  return 0;
}

/** Ataque desarmado: toda ficha nova vem com ele "equipado", mas ele não ocupa a mão. */
export const isUnarmed = (e) => e.kind === "weapon" && e.item.name === "Unarmed Strike";

function dualShield(player) {
  return (player.classes || []).some((c) => (c.skills || []).some((s) => s.specialSkill === "Dual Shieldbearer" && s.currentLvl === 1));
}

/**
 * Equipa (want) ou guarda um item. Sem mãos livres, guarda o que estava nas mãos;
 * armadura e acessório trocam o que já estava. Devolve a ficha nova e o que foi guardado.
 */
export function applyEquip(p, entry, want = !entry.item.isEquipped) {
  const { kind, index, item } = entry;
  const swapped = [];
  const next = { ...p };
  const setEq = (list, i, v) => {
    next[list] = (next[list] || []).map((x, j) => (j === i ? { ...x, isEquipped: v } : x));
  };
  if (want) {
    const hands = handsOf(kind, item);
    if (hands > 0) {
      let cur = allItems(next).filter((e) => e.item.isEquipped && handsOf(e.kind, e.item) > 0);
      const usedBy = (list) => list.reduce((n, e) => n + handsOf(e.kind, e.item), 0);
      // Faltou mão: o ataque desarmado sai primeiro, sem tirar o que a pessoa segura.
      if (usedBy(cur) + hands > 2) {
        cur.filter(isUnarmed).forEach((e) => setEq(KINDS.weapon.list, e.index, false));
        cur = cur.filter((e) => !isUnarmed(e));
      }
      const used = usedBy(cur);
      const twoShields = kind === "shield" && dualShield(p) && cur.every((e) => e.kind === "shield");
      if (used + hands > 2 && !twoShields) {
        cur.forEach((e) => {
          swapped.push(e.item.name);
          setEq(KINDS[e.kind].list, e.index, false);
        });
      }
    }
    if (kind === "armor" || kind === "accessory") {
      (next[KINDS[kind].list] || []).forEach((x, j) => {
        if (x.isEquipped && j !== index) {
          swapped.push(x.name);
          setEq(KINDS[kind].list, j, false);
        }
      });
    }
  }
  setEq(KINDS[kind].list, index, want);
  return { next, swapped };
}

/** Monta a lista única de itens, com índice na lista original. */
/**
 * Todos os itens da ficha numa lista só, na ordem escolhida pela pessoa
 * (campo `order` de cada item). Itens sem ordem vão para o fim, na ordem
 * em que foram criados.
 */
export function allItems(player) {
  const out = [];
  let seq = 0;
  Object.entries(KINDS).forEach(([kind, k]) =>
    (player[k.list] || []).forEach((item, index) => {
      const o = Number(item?.order);
      out.push({ kind, index, item, key: `${kind}-${index}`, sort: Number.isFinite(o) ? o : 1e6 + seq });
      seq++;
    })
  );
  return out.sort((a, b) => a.sort - b.sort);
}

/**
 * Grava a ordem (lista de chaves "tipo-índice") no campo `order` de cada item.
 * `place` = { n, columns } guarda também a coluna da galeria com n colunas (em
 * `gallery`); "reset" esquece as colunas e deixa a galeria se encaixar sozinha.
 */
function applyOrder(setPlayer, keys, place) {
  setPlayer((p) => {
    const next = { ...p };
    const touched = new Set();
    keys.forEach((key, pos) => {
      const cut = key.lastIndexOf("-");
      const K = KINDS[key.slice(0, cut)];
      const i = Number(key.slice(cut + 1));
      if (!K || !next[K.list]?.[i]) return;
      if (!touched.has(K.list)) {
        next[K.list] = [...next[K.list]];
        touched.add(K.list);
      }
      const { gallery, ...item } = next[K.list][i];
      const col = place?.columns?.[key];
      const cols = place === "reset" ? null : col == null ? gallery : { ...gallery, [place.n]: col };
      next[K.list][i] = { ...item, order: pos, ...(cols ? { gallery: cols } : {}) };
    });
    return next;
  });
}

export function itemName(entry, t) {
  const { kind, item } = entry;
  return t(kind === "custom" ? normalizeCustom(item).name : item.name || "") || KINDS[kind].label;
}

function ReorderRow({ entry, t, pos, total, onMove, onDrop }) {
  const controls = useDragControls();
  const K = KINDS[entry.kind];
  return (
    <Reorder.Item
      value={entry.key}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      className="flex select-none items-center gap-2 rounded-xl border bg-card px-2 py-1.5"
      whileDrag={{ scale: 1.02, boxShadow: "0 8px 24px rgba(0,0,0,.18)", zIndex: 10 }}
    >
      <button
        type="button"
        aria-label="Arrastar"
        onPointerDown={(e) => controls.start(e)}
        className="grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted-foreground hover:bg-muted active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", entry.item.isEquipped ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
        {(() => { const I = (entry.kind === "custom" && weaponIcon(normalizeCustom(entry.item).icon)) || K.icon; return <I className="size-4" />; })()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block break-words sm:truncate text-sm font-semibold">{itemName(entry, t)}</span>
        <span className="block text-[0.6875rem] text-muted-foreground">
          {K.label}
          {entry.item.isEquipped ? " · equipado" : ""}
        </span>
      </span>
      <span className="w-6 text-center text-xs tabular-nums text-muted-foreground">{pos + 1}</span>
      <div className="flex shrink-0 gap-0.5">
        <Button size="icon-sm" variant="ghost" aria-label="Subir" disabled={pos === 0} onClick={() => onMove(pos, pos - 1)}>
          <ArrowUp />
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label="Descer" disabled={pos === total - 1} onClick={() => onMove(pos, pos + 1)}>
          <ArrowDown />
        </Button>
      </div>
    </Reorder.Item>
  );
}

/** Lista para arrastar (ou usar as setas) e escolher a ordem dos itens. */
function ReorderList({ items, t, setPlayer, onDone }) {
  const byKey = useMemo(() => Object.fromEntries(items.map((e) => [e.key, e])), [items]);
  const [keys, setKeys] = useState(() => items.map((e) => e.key));
  const keysRef = React.useRef(keys);
  keysRef.current = keys;

  // Itens que entraram ou saíram enquanto a lista estava aberta.
  React.useEffect(() => {
    setKeys((cur) => {
      const kept = cur.filter((k) => byKey[k]);
      const extra = items.map((e) => e.key).filter((k) => !kept.includes(k));
      return extra.length || kept.length !== cur.length ? [...kept, ...extra] : cur;
    });
  }, [byKey, items]);

  const commit = (list) => applyOrder(setPlayer, list || keysRef.current, "reset");
  const move = (from, to) => {
    const list = [...keys];
    const [k] = list.splice(from, 1);
    list.splice(to, 0, k);
    setKeys(list);
    commit(list);
  };
  const sortBy = (fn) => {
    const list = [...keys].sort((a, b) => fn(byKey[a], byKey[b]));
    setKeys(list);
    commit(list);
  };
  const kindOrder = Object.keys(KINDS);

  return (
    <section className="flex flex-col gap-2 rounded-2xl border border-primary/40 bg-primary/5 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Organizar equipamento</p>
          <p className="text-xs text-muted-foreground">Arraste pela alça ou use as setas. A ordem fica salva na ficha.</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => sortBy((a, b) => Number(!!b.item.isEquipped) - Number(!!a.item.isEquipped))}>
          Equipados primeiro
        </Button>
        <Button size="sm" variant="outline" onClick={() => sortBy((a, b) => kindOrder.indexOf(a.kind) - kindOrder.indexOf(b.kind))}>
          Por tipo
        </Button>
        <Button size="sm" variant="outline" onClick={() => sortBy((a, b) => itemName(a, t).localeCompare(itemName(b, t), "pt-BR"))}>
          A–Z
        </Button>
        <Button size="sm" onClick={onDone}>
          <Check className="size-3.5" /> Concluir
        </Button>
      </div>
      <Reorder.Group axis="y" values={keys} onReorder={setKeys} className="flex flex-col gap-1.5">
        {keys.map((k, pos) =>
          byKey[k] ? <ReorderRow key={k} entry={byKey[k]} t={t} pos={pos} total={keys.length} onMove={move} onDrop={() => commit()} /> : null
        )}
      </Reorder.Group>
    </section>
  );
}

function Stat({ label, children, className }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md bg-muted/70 px-1.5 py-0.5 text-[0.6875rem]", className)}>
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold">{children}</span>
    </span>
  );
}

function TypeChip({ type }) {
  const d = damageType(type);
  if (!d) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[0.6875rem] font-semibold [&_svg]:size-3" style={{ color: d.color, borderColor: d.color + "70", background: d.color + "14" }}>
      <TypeIcon type={type} /> {d.label}
    </span>
  );
}

/** Tipo de dano da arma equipada, para o efeito de fundo do card. */
const auraOf = (kind, item) => {
  if (!item.isEquipped || (kind !== "weapon" && kind !== "custom")) return null;
  return (kind === "custom" ? normalizeCustom(item) : item).type || "physical";
};

/** Reflexo rápido, uma vez, ao equipar armadura, escudo ou acessório. */
export function EquipGlint({ kind, on }) {
  const fresh = useTurnedOn(on);
  if (!on || !fresh || !["armor", "shield", "accessory"].includes(kind)) return null;
  return <span aria-hidden="true" className="aq-glint aq-glint-fresh"><i /></span>;
}

export function ItemStats({ kind, item, t }) {
  if (kind === "weapon" || kind === "custom") {
    const w = kind === "custom" ? normalizeCustom(item) : item;
    const d = kind === "custom" ? customDefense(item) : null;
    return (
      <>
        <Stat label="Precisão">【{attrShort(w.att1)} + {attrShort(w.att2)}】{signed(Number(w.prec) || 0)}</Stat>
        <Stat label="Dano">【RA {signed(Number(w.damage) || 0) || "+0"}】</Stat>
        <TypeChip type={w.type || "physical"} />
        <Stat label="">{w.hands === 2 ? "Duas mãos" : "Uma mão"}</Stat>
        <Stat label="">{w.melee ? "Corpo a corpo" : "À distância"}</Stat>
        {d?.def ? <Stat label="DEF">{signed(d.def)}</Stat> : null}
        {d?.mdef ? <Stat label="DEF M">{signed(d.mdef)}</Stat> : null}
      </>
    );
  }
  if (kind === "armor") {
    const def = (item.def || 0) + (item.defModifier || 0);
    const mdef = (item.mdef || 0) + (item.mDefModifier || 0);
    const init = (item.init || 0) + (item.initModifier || 0);
    return (
      <>
        <Stat label="DEF">{item.martial ? def : `DES${signed(def)}`}</Stat>
        <Stat label="DEF M">{item.martial ? mdef : `AST${signed(mdef)}`}</Stat>
        {!item.rework && <Stat label="Inic.">{init ? signed(init) : "—"}</Stat>}
      </>
    );
  }
  if (kind === "shield") {
    const init = (item.init || 0) + (item.initModifier || 0);
    return (
      <>
        <Stat label="DEF">+{(item.def || 0) + (item.defModifier || 0)}</Stat>
        <Stat label="DEF M">+{(item.mdef || 0) + (item.mDefModifier || 0)}</Stat>
        {init !== 0 && <Stat label="Inic.">{signed(init)}</Stat>}
      </>
    );
  }
  if (kind === "accessory") {
    return [["PV", item.hpModifier], ["PM", item.mpModifier], ["PI", item.ipModifier]].map(([label, v]) =>
      Number(v) ? <Stat key={label} label={label}>{signed(Number(v))}</Stat> : null
    );
  }
  if (kind === "item") {
    return (
      <>
        <Stat label="Qtd.">{Number(item.quantity) || 1}</Stat>
        {item.cost ? <Stat label="Valor">{item.cost} z</Stat> : null}
      </>
    );
  }
  return null;
}

/** Criar ou editar um item comum (poção, chave, mapa...). */
function GenericItemDialog({ open, onOpenChange, initial, onSave, materials }) {
  const [form, setForm] = useState({ name: "", quantity: 1, cost: 0, description: "" });
  React.useEffect(() => {
    if (open) setForm({ name: "", quantity: 1, cost: 0, description: "", ...(initial || {}) });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const save = () => {
    if (!form.name.trim()) return;
    onSave({
      ...form,
      name: form.name.trim().slice(0, 80),
      quantity: Math.max(1, Math.floor(Number(form.quantity) || 1)),
      cost: Math.max(0, Math.floor(Number(form.cost) || 0)),
      description: String(form.description || "").slice(0, 1000),
    });
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="size-5 text-primary" /> {initial ? "Editar item" : "Novo item"}
          </DialogTitle>
          <DialogDescription>Poções, chaves, mapas, materiais... qualquer coisa que o personagem carregue.</DialogDescription>
        </DialogHeader>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
          <label className="grid min-w-0 gap-1 text-sm font-medium">
            Nome
            <Input autoFocus value={form.name} onChange={set("name")} placeholder="Ex.: Poção de cura" onKeyDown={(e) => e.key === "Enter" && save()} />
          </label>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
            <label className="grid min-w-0 gap-1 text-sm font-medium">
              Quantidade
              <Input type="number" min={1} value={form.quantity} onChange={set("quantity")} />
            </label>
            <label className="grid min-w-0 gap-1 text-sm font-medium">
              Valor (z)
              <Input type="number" min={0} value={form.cost} onChange={set("cost")} />
            </label>
          </div>
          {(materials || form.material) && (
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={!!form.material} onCheckedChange={(v) => setForm((f) => ({ ...f, material: v }))} /> É um material (paga projetos e fabricação pelo valor)
          </label>
          )}
          <div className="grid min-w-0 gap-1 text-sm font-medium">
            Descrição
            <MarkdownField
              value={form.description}
              onChange={(v) => set("description")({ target: { value: v } })}
              minRows={3}
              maxLength={2000}
              brackets
              placeholder="Efeito, de onde veio, observações..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button disabled={!form.name.trim()} onClick={save}>
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* Descrições recolhidas na galeria (escolha guardada neste aparelho). */
const DESC_KEY = "aniq.inv.descClosed";
const readDescClosed = () => {
  try {
    return localStorage.getItem(DESC_KEY) !== "0";
  } catch {
    return true;
  }
};
const descListeners = new Set();
let descClosed = readDescClosed();
function setDescClosed(v) {
  descClosed = v;
  try {
    localStorage.setItem(DESC_KEY, v ? "1" : "0");
  } catch {
    /* sem armazenamento */
  }
  descListeners.forEach((fn) => fn());
}
const useDescClosed = () =>
  React.useSyncExternalStore(
    (fn) => (descListeners.add(fn), () => void descListeners.delete(fn)),
    () => descClosed
  );

/**
 * Descrição do item: recolhida em poucas linhas quando é comprida, com "Ver tudo" / "Recolher".
 * Segue a escolha geral (botão Descrições), e cada card ainda abre ou fecha sozinho.
 */
function ItemDescription({ text }) {
  const closedAll = useDescClosed();
  const [open, setOpen] = useState(!closedAll);
  const [long, setLong] = useState(false);
  const ref = useRef(null);
  useEffect(() => setOpen(!closedAll), [closedAll]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setLong(el.scrollHeight > 104);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text]);
  const clamp = long && !open;
  return (
    <div className="rounded-lg bg-muted/40 px-2 py-1.5 text-xs">
      <div className="flex gap-1.5">
        <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
        <div
          ref={ref}
          // Aberta, a descrição comprida rola dentro do card em vez de esticá-lo sem fim.
          className={cn("min-w-0 flex-1", clamp ? "max-h-24 overflow-hidden [mask-image:linear-gradient(#000_60%,transparent)]" : long ? "max-h-80 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin]" : "overflow-hidden")}
          tabIndex={long && open ? 0 : undefined}
          aria-label={long && open ? "Descrição do item (role para ler)" : undefined}
        >
          <Markdown className="min-w-0 text-xs">{text}</Markdown>
        </div>
      </div>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="mt-1 flex w-full items-center justify-center gap-1 rounded-md py-0.5 text-[0.6875rem] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {open ? "Recolher" : "Ver tudo"} <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
        </button>
      )}
    </div>
  );
}

/** O que muda ao equipar: { rows, swapped }, ou null quando nada muda. */
function previewEquip(player, entry) {
  if (entry.kind === "item" || entry.item.isEquipped) return null;
  const { next, swapped } = applyEquip(player, entry, true);
  const rows = equipDiff(player, next);
  return rows.length || swapped.length ? { rows, swapped: swapped.filter(Boolean) } : null;
}
const diffText = (diff, t) =>
  [...diff.rows.map((r) => `${r.weapon ? `${t(r.weapon)}: ` : ""}${r.label} ${r.from} → ${r.to}`), diff.swapped.length && `guarda ${diff.swapped.map((n) => t(n)).join(", ")}`].filter(Boolean).join(" · ");

function EquipDiff({ diff, t, className }) {
  if (!diff) return null;
  return (
    <p className={cn("m-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs tabular-nums", className)}>
      <span className="text-muted-foreground">Se equipar:</span>
      {diff.rows.map((r) => (
        <span key={`${r.weapon || ""}-${r.label}`} className="whitespace-nowrap">
          {r.weapon && <span className="text-muted-foreground">{t(r.weapon)}: </span>}
          {r.label} {r.from} → <b className={r.up ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}>{r.to}</b>
        </span>
      ))}
      {diff.swapped.length > 0 && <span className="text-muted-foreground">guarda {diff.swapped.map((n) => t(n)).join(", ")}</span>}
    </p>
  );
}

function ItemCard({ entry, diff, t, isEditMode, onToggle, onEdit, onDelete, onGive, onQty }) {
  const { kind, item } = entry;
  const K = KINDS[kind];
  const Icon = (kind === "custom" && weaponIcon(normalizeCustom(item).icon)) || (kind === "weapon" && item.melee === false ? Crosshair : K.icon);
  const name = t(kind === "custom" ? normalizeCustom(item).name : item.name || "");
  const category = kind === "weapon" || kind === "custom" ? t(item.category || "") : kind === "armor" ? "Armadura" : kind === "shield" ? "Escudo" : kind === "item" ? (item.material ? "Material" : "Item") : "Acessório";
  const qualityRaw = String((kind === "item" ? item.description : item.quality) || "").trim();
  const quality = plain(qualityRaw);
  const qty = Number(item.quantity) || 1;
  const on = !!item.isEquipped;

  return (
    <article
      data-gear={entry.key}
      data-gear-at="bag"
      className={cn(
        "relative isolate flex flex-col gap-2 rounded-xl border bg-card p-3 transition-colors",
        on ? "border-primary/60 bg-primary/5 shadow-[0_0_0_1px_var(--color-primary)]/10" : "hover:border-foreground/20"
      )}
    >
      <DamageAura type={auraOf(kind, item)} />
      <EquipGlint kind={kind} on={on} />
      <div className="flex items-start gap-3">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h4 className="break-words sm:truncate font-bold leading-tight">{name || K.label}</h4>
            {item.martial && <span className="shrink-0 rounded bg-amber-500/15 px-1 text-[0.625rem] font-bold uppercase text-amber-800 dark:text-amber-300">Marcial</span>}
            {item.magicannon && <span className="shrink-0 rounded bg-primary/15 px-1 text-[0.625rem] font-bold uppercase text-primary">Magicanhão</span>}
          </div>
          <p className="text-xs text-muted-foreground">
            {category}
            {item.cost ? ` · ${item.cost} z` : ""}
          </p>
        </div>
        {kind === "item" ? (
          isEditMode ? (
            <div className="flex shrink-0 items-center gap-0.5 rounded-lg border p-0.5">
              <button type="button" aria-label="Menos um" disabled={qty <= 1} onClick={() => onQty(qty - 1)} className="grid size-6 place-items-center rounded-md hover:bg-muted disabled:opacity-40">
                <Minus className="size-3.5" />
              </button>
              <span className="min-w-6 text-center text-sm font-bold tabular-nums">{qty}</span>
              <button type="button" aria-label="Mais um" onClick={() => onQty(qty + 1)} className="grid size-6 place-items-center rounded-md hover:bg-muted">
                <Plus className="size-3.5" />
              </button>
            </div>
          ) : (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold tabular-nums">×{qty}</span>
          )
        ) : isEditMode ? (
          <label className="flex shrink-0 cursor-pointer flex-col items-center gap-0.5">
            <Switch checked={on} onCheckedChange={onToggle} aria-label={on ? "Desequipar" : "Equipar"} />
            <span className={cn("text-[0.625rem] font-semibold uppercase", on ? "text-primary" : "text-muted-foreground")}>{on ? "Equipado" : "Guardado"}</span>
          </label>
        ) : (
          on && <span className="rounded-full bg-primary px-2 py-0.5 text-[0.625rem] font-bold uppercase text-primary-foreground">Equipado</span>
        )}
      </div>
      <div className="flex flex-wrap gap-1">
        <ItemStats kind={kind} item={item} t={t} />
      </div>
      <EquipDiff diff={diff} t={t} />
      {quality && <ItemDescription text={qualityRaw} />}
      {isEditMode && (
        <div className="mt-auto flex justify-end gap-1 border-t border-dashed pt-2">
          {onGive && (
            <Button size="sm" variant="ghost" className="mr-auto" onClick={onGive}>
              <Gift className="size-3.5" /> Dar a aliado
            </Button>
          )}
          {onEdit && (
            <Button size="sm" variant="ghost" onClick={onEdit}>
              <Pencil className="size-3.5" /> Editar
            </Button>
          )}
          {onDelete && (
            <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-red-500" onClick={onDelete} aria-label="Remover">
              <Trash2 className="size-3.5" />
            </Button>
          )}
        </div>
      )}
    </article>
  );
}

/** Mesmo item em uma linha compacta (modo Lista). Clique para ver a descrição. */
function ItemRow({ entry, diff, t, isEditMode, onToggle, onEdit, onDelete, onGive, onQty }) {
  const { kind, item } = entry;
  const [open, setOpen] = useState(false);
  const K = KINDS[kind];
  const Icon = (kind === "custom" && weaponIcon(normalizeCustom(item).icon)) || (kind === "weapon" && item.melee === false ? Crosshair : K.icon);
  const name = t(kind === "custom" ? normalizeCustom(item).name : item.name || "");
  const qualityRaw = String((kind === "item" ? item.description : item.quality) || "").trim();
  const quality = plain(qualityRaw);
  const qty = Number(item.quantity) || 1;
  const on = !!item.isEquipped;

  return (
    <div data-gear={entry.key} data-gear-at="bag" className={cn("relative isolate rounded-xl border bg-card transition-colors", on ? "border-primary/50 bg-primary/5" : "hover:border-foreground/20")}>
      <DamageAura type={auraOf(kind, item)} />
      <EquipGlint kind={kind} on={on} />
      <div className="flex items-center gap-2.5 px-2.5 py-2">
        <button
          type="button"
          onClick={() => (quality || diff) && setOpen((v) => !v)}
          className={cn("flex min-w-0 flex-1 items-center gap-2.5 text-left", !quality && !diff && "cursor-default")}
          aria-expanded={quality || diff ? open : undefined}
        >
          <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
            <Icon className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="break-words sm:truncate text-sm font-semibold">{name || K.label}</span>
              {item.martial && <span className="shrink-0 rounded bg-amber-500/15 px-1 text-[0.5625rem] font-bold uppercase text-amber-800 dark:text-amber-300">Marcial</span>}
            </span>
            <span className="block break-words sm:truncate text-[0.6875rem] text-muted-foreground">
              {K.label}
              {item.cost ? ` · ${item.cost} z` : ""}
              {quality ? ` · ${quality}` : ""}
            </span>
          </span>
        </button>
        <div className="hidden shrink-0 flex-wrap justify-end gap-1 md:flex md:max-w-[45%]">
          <ItemStats kind={kind} item={item} t={t} />
        </div>
        {kind === "item" ? (
          isEditMode ? (
            <div className="flex shrink-0 items-center rounded-lg border">
              <button type="button" aria-label="Menos um" disabled={qty <= 1} onClick={() => onQty(qty - 1)} className="grid size-6 place-items-center hover:bg-muted disabled:opacity-40">
                <Minus className="size-3" />
              </button>
              <span className="min-w-5 text-center text-xs font-bold tabular-nums">{qty}</span>
              <button type="button" aria-label="Mais um" onClick={() => onQty(qty + 1)} className="grid size-6 place-items-center hover:bg-muted">
                <Plus className="size-3" />
              </button>
            </div>
          ) : (
            <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-bold tabular-nums">×{qty}</span>
          )
        ) : isEditMode ? (
          <Switch checked={on} onCheckedChange={onToggle} aria-label={on ? "Desequipar" : "Equipar"} title={on ? "Equipado" : diff ? `Se equipar: ${diffText(diff, t)}` : "Guardado"} className="shrink-0" />
        ) : (
          on && <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[0.625rem] font-bold uppercase text-primary-foreground">Equipado</span>
        )}
        {isEditMode && (
          <div className="flex shrink-0">
            {onGive && (
              <Button size="icon-sm" variant="ghost" onClick={onGive} aria-label="Dar a aliado" title="Dar a aliado">
                <Gift />
              </Button>
            )}
            {onEdit && (
              <Button size="icon-sm" variant="ghost" onClick={onEdit} aria-label="Editar" title="Editar">
                <Pencil />
              </Button>
            )}
            {onDelete && (
              <Button size="icon-sm" variant="ghost" className="text-muted-foreground hover:text-red-500" onClick={onDelete} aria-label="Remover" title="Remover">
                <Trash2 />
              </Button>
            )}
          </div>
        )}
      </div>
      {open && (quality || diff) && (
        <div className="flex flex-col gap-2 border-t border-dashed px-3 py-2">
          <div className="flex flex-wrap gap-1 md:hidden">
            <ItemStats kind={kind} item={item} t={t} />
          </div>
          <EquipDiff diff={diff} t={t} />
          {quality && (
          <div className="flex gap-1.5 text-xs">
            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <Markdown className="min-w-0 text-xs">{qualityRaw}</Markdown>
          </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Aba Equipamento: resumo (mãos, defesas, zênites), botões para adicionar e
 * a lista de todos os itens com equipar/guardar, editar e remover.
 * Equipar troca automaticamente o que estiver ocupando as mãos ou o espaço.
 */
/**
 * Espaço de equipamento (mão, armadura, acessório): clicar abre a lista do que cabe ali para equipar,
 * e o que está no espaço pode ser guardado. Equipar segue a regra de mãos de sempre (toggle).
 * `bare`: sem a caixa tracejada (o botão Trocar dos espaços do cartão Equipado).
 */
export function SlotPicker({ player, editable, label, items, kinds, current, onToggle, t, className, bare = false, align = "start", children }) {
  const [open, setOpen] = useState(false);
  const box = cn(!bare && "flex w-full flex-col justify-center rounded-xl border-2 border-dashed px-3 py-2 text-left", className);
  if (!editable) return <div className={box}>{children}</div>;
  const fits = items.filter((e) => kinds.includes(e.kind));
  const nameOf = (e) => t(e.kind === "custom" ? normalizeCustom(e.item).name : e.item.name || "") || KINDS[e.kind].label;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" title={`Escolher: ${label}`} className={cn(box, "outline-none transition-colors hover:border-primary/60 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring")}>
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent align={align} className="tw w-80 p-1.5">
        <p className="px-2 pb-1 pt-1 text-xs font-semibold">{label}</p>
        {fits.length === 0 && <p className="px-2 py-2 text-xs text-muted-foreground">Nada no inventário cabe aqui.</p>}
        <div className="max-h-72 overflow-y-auto">
          {fits.map((e) => {
            const Icon = (e.kind === "custom" && weaponIcon(normalizeCustom(e.item).icon)) || KINDS[e.kind].icon;
            const on = !!e.item.isEquipped;
            const elsewhere = on && current?.key !== e.key;
            const diff = open ? previewEquip(player, e) : null;
            return (
              <button
                key={e.key}
                type="button"
                disabled={elsewhere}
                onClick={() => {
                  onToggle(e);
                  setOpen(false);
                }}
                className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted disabled:opacity-50 disabled:hover:bg-transparent", on && "font-semibold text-primary")}
              >
                <Icon className="size-4 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{nameOf(e)}</span>
                  {diff?.rows.length > 0 && <span className="block text-[0.6875rem] font-normal tabular-nums text-muted-foreground">{diffText({ ...diff, swapped: [] }, t)}</span>}
                </span>
                <span className="shrink-0 text-[0.6875rem] text-muted-foreground">
                  {on ? (elsewhere ? "na outra mão" : "guardar") : e.kind === "shield" ? "1 mão" : e.kind === "weapon" || e.kind === "custom" ? `${handsOf(e.kind, e.item)} ${handsOf(e.kind, e.item) === 1 ? "mão" : "mãos"}` : "equipar"}
                </span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Zênites: clicar abre a conta para gastar, receber ou corrigir o valor. */
function ZenitPicker({ zenit, onChange }) {
  const [open, setOpen] = useState(false);
  const [n, setN] = useState("");
  const amount = Math.max(0, Number(n) || 0);
  const apply = (v) => {
    onChange(v);
    setN("");
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" title="Mudar os zênites" className="flex items-center gap-1 rounded-full outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          <Coins className="size-3.5" /> {zenit} z
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="tw w-64 space-y-2 p-3">
        <p className="m-0 text-xs font-semibold">Zênites: {zenit} z</p>
        <Input
          type="number"
          min={0}
          autoFocus
          value={n}
          onChange={(e) => setN(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && amount && apply(Number(zenit) + amount)}
          placeholder="Quantidade"
          aria-label="Quantidade de zênites"
        />
        <div className="grid grid-cols-3 gap-1.5">
          <Button size="sm" variant="outline" disabled={!amount} onClick={() => apply(Number(zenit) - amount)}>
            <Minus /> Gastar
          </Button>
          <Button size="sm" variant="outline" disabled={!amount} onClick={() => apply(Number(zenit) + amount)}>
            <Plus /> Ganhar
          </Button>
          <Button size="sm" variant="ghost" disabled={n === ""} onClick={() => apply(amount)} title="Trocar o total por este valor">
            Definir
          </Button>
        </div>
        {Number(zenit) - amount < 0 && amount > 0 && <p className="m-0 text-[0.6875rem] text-amber-700 dark:text-amber-300">Gastar mais do que tem deixa em 0.</p>}
      </PopoverContent>
    </Popover>
  );
}

/** Botão geral: recolher ou abrir as descrições de todos os cards. */
function DescToggle() {
  const closed = useDescClosed();
  return (
    <Button size="sm" variant="ghost" aria-pressed={!closed} onClick={() => setDescClosed(!closed)} title={closed ? "Mostrar as descrições inteiras" : "Recolher as descrições compridas"} className="h-7 px-2 text-xs">
      <ChevronsUpDown className="size-3.5" /> {closed ? "Abrir descrições" : "Recolher descrições"}
    </Button>
  );
}

/**
 * Inventário. `bag` (visual em abas): só os itens guardados, com o título "Mochila" e sem o
 * resumo de mãos e defesas (que fica no cartão Equipado). `locked` (cadeado fechado):
 * dá para equipar, mudar quantidades e dar a aliados, mas não criar, editar nem remover.
 */
export default function EquipmentInventory({ player, setPlayer, isEditMode, onAdd, onEdit, onDelete, onUpload, bag = false, locked = false }) {
  const art = useCardArt(Package);
  const { t } = useTranslate();
  const [filter, setFilter] = useState("all");
  const [onlyEquipped, setOnlyEquipped] = useState(false);
  const [q, setQ] = useState("");
  useSheetJump("item", ({ name }) => {
    setFilter("all");
    setQ(name);
  });
  const [note, setNote] = useState(null);
  const [itemDialog, setItemDialog] = useState(null); // { index? } para criar/editar item comum
  const [giving, setGiving] = useState(null);
  const [givingZenit, setGivingZenit] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [view, setViewState] = useState(readView);
  const setView = (v) => {
    setViewState(v);
    saveView(v);
  };
  // Trocar itens com aliados é só do dono (o mestre entrega recompensas pelo combate).
  const [user] = useAuthState(auth);
  const mine = user?.uid === player.uid;
  const giveItems = useGroupAllies(player.id, "giveItems");
  const giveZenit = useGroupAllies(player.id, "giveZenit");
  const itemAllies = mine ? giveItems : [];
  const zenitAllies = mine ? giveZenit : [];

  const saveItem = (data) => {
    const index = itemDialog?.index;
    setPlayer((p) => {
      const list = [...(p.items || [])];
      if (index == null) list.push(data);
      else list[index] = { ...list[index], ...data };
      return { ...p, items: list };
    });
  };
  const setQty = (index, quantity) =>
    setPlayer((p) => ({ ...p, items: (p.items || []).map((x, j) => (j === index ? { ...x, quantity } : x)) }));
  const [rareOpen, setRareOpen] = useState(false);
  const add = (kind) => (kind === "item" ? setItemDialog({}) : onAdd(kind));
  const edit = (kind, index) => (kind === "item" ? setItemDialog({ index }) : onEdit(kind, index));
  const remove = (kind, index) =>
    kind === "item" ? removeAt(setPlayer, ["items"], index, player.items?.[index]?.name) : onDelete(kind, index);

  const items = useMemo(() => allItems(player), [player]);
  const derived = useDerived(player);
  const equipped = items.filter((e) => e.item.isEquipped);
  const handItems = equipped.filter((e) => handsOf(e.kind, e.item) > 0);
  const handSlots = [];
  handItems.forEach((e) => {
    for (let i = 0; i < handsOf(e.kind, e.item); i++) handSlots.push(e);
  });
  const armor = equipped.find((e) => e.kind === "armor");
  const accessory = equipped.find((e) => e.kind === "accessory");

  const toggle = (entry) => {
    const want = !entry.item.isEquipped;
    playSfx(want ? "equip" : "stow");
    flyGear(entry.key, want, itemName(entry, t));
    let swapped = [];
    setPlayer((p) => {
      const out = applyEquip(p, entry, want);
      swapped = out.swapped;
      return out.next;
    });
    setNote(want && swapped.length ? `Guardado para liberar espaço: ${swapped.filter(Boolean).join(", ")}.` : null);
  };

  const diffs = useMemo(() => (isEditMode ? Object.fromEntries(items.map((e) => [e.key, previewEquip(player, e)])) : {}), [items, player, isEditMode]);

  const kinds = FILTERS.find((f) => f.id === filter)?.kinds;
  const qq = q.trim().toLowerCase();
  const shown = items.filter(
    (e) =>
      (!kinds || kinds.includes(e.kind)) &&
      (!onlyEquipped || e.item.isEquipped) &&
      (!bag || !e.item.isEquipped) &&
      (!qq || String(e.item.name || "").toLowerCase().includes(qq) || plain(e.item.quality).toLowerCase().includes(qq))
  );
  /**
   * Nova arrumação dos itens visíveis. Com um filtro ligado, os escondidos
   * ficam onde estavam: só os lugares dos visíveis são redistribuídos.
   */
  const arrange = (ids, n, columns) => {
    const visible = new Set(ids);
    let i = 0;
    applyOrder(setPlayer, items.map((e) => (visible.has(e.key) ? ids[i++] : e.key)), n > 1 ? { n, columns } : null);
  };
  const count = (f) => items.filter((e) => !f.kinds || f.kinds.includes(e.kind)).length;
  const zenit = player.info?.zenit ?? 0;

  return (
    <div className="tw flex flex-col gap-3">
      {mine && <OffersPanel player={player} setPlayer={setPlayer} isEditMode={isEditMode} />}
      {/* Resumo */}
      <section data-slot="section-card" className="overflow-hidden rounded-2xl border bg-card">
        <header style={art?.style} className={cn("flex items-center gap-2.5 px-4 py-3 sm:px-5", art ? art.head : "border-b border-primary/20 bg-primary/15")}>
          {art?.back()}
          {!art && (
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Swords className="size-4" />
            </span>
          )}
          <div className={cn("min-w-0 flex-1", art?.text)}>
            <h2 className={cn("text-base font-semibold leading-tight", art?.title)}>{bag ? "Mochila" : "Equipamento"}</h2>
            <p className="text-xs text-muted-foreground">{items.length} ite{items.length === 1 ? "m" : "ns"} · {equipped.length} equipado{equipped.length === 1 ? "" : "s"}</p>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
            {isEditMode ? (
              <ZenitPicker zenit={zenit} onChange={(v) => setPlayer((p) => ({ ...p, info: { ...p.info, zenit: Math.max(0, v) } }))} />
            ) : (
              <>
                <Coins className="size-3.5" /> {zenit} z
              </>
            )}
            {isEditMode && zenitAllies.length > 0 && Number(zenit) > 0 && (
              <button type="button" onClick={() => setGivingZenit(true)} title="Transferir zênites a um aliado" className="-mr-1 ml-0.5 grid size-5 place-items-center rounded-full hover:bg-amber-500/25">
                <Send className="size-3" />
              </button>
            )}
          </span>
        </header>
        {!bag && <div className="grid gap-3 p-4 sm:grid-cols-[1.4fr_1fr] sm:px-5">
          {/* Mãos e espaços */}
          <div className="grid grid-cols-2 gap-2">
            {[0, 1].map((i) => {
              const e = handSlots[i];
              const same = i === 1 && e && e === handSlots[0];
              return (
                <SlotPicker player={player} key={i} editable={isEditMode} label={`Mão ${i === 0 ? "principal" : "secundária"}`} items={items} kinds={["weapon", "custom", "shield"]} current={e} onToggle={toggle} t={t} className={cn("min-h-16", e && "border-solid border-primary/40 bg-primary/5")}>
                  <span className="flex items-center gap-1 text-[0.625rem] font-bold uppercase tracking-wide text-muted-foreground">
                    <Hand className={cn("size-3", i === 0 && "-scale-x-100")} /> Mão {i === 0 ? "principal" : "secundária"}
                  </span>
                  <span className={cn("break-words sm:truncate text-sm font-semibold", !e && "text-muted-foreground")}>
                    {e ? (same ? "↳ (duas mãos)" : t(e.kind === "custom" ? normalizeCustom(e.item).name : e.item.name || "")) : "Livre"}
                  </span>
                </SlotPicker>
              );
            })}
            {[["Armadura", armor, Shirt, "armor"], ["Acessório", accessory, Gem, "accessory"]].map(([label, e, I, kind]) => (
              <SlotPicker player={player} key={label} editable={isEditMode} label={label} items={items} kinds={[kind]} current={e} onToggle={toggle} t={t} className={cn("min-h-12", e && "border-solid border-primary/40 bg-primary/5")}>
                <span className="flex items-center gap-1 text-[0.625rem] font-bold uppercase tracking-wide text-muted-foreground">
                  <I className="size-3" /> {label}
                </span>
                <span className={cn("break-words sm:truncate text-sm font-semibold", !e && "text-muted-foreground")}>{e ? t(e.item.name || "") : "Nenhum"}</span>
              </SlotPicker>
            ))}
          </div>
          {/* Defesas */}
          <div className="grid grid-cols-3 gap-2">
            {[["DEF", derived.def?.value, Shield], ["DEF M", derived.mdef?.value, Sparkles], ["Inic.", derived.init?.value, Swords]].map(([label, v, I]) => (
              <div key={label} className="flex flex-col items-center justify-center rounded-xl border bg-muted/30 p-2">
                <I className="size-4 text-muted-foreground" />
                <span className="text-2xl font-black tabular-nums">{v ?? "—"}</span>
                <span className="text-[0.625rem] font-bold uppercase text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>}
        {isEditMode && !locked && (
          <div className={cn("flex flex-wrap items-center gap-1.5 px-4 py-3 sm:px-5", !bag && "border-t")}>
            <span className="mr-1 text-xs font-semibold uppercase text-muted-foreground">Adicionar</span>
            {Object.entries(KINDS).map(([kind, k]) => (
              <Button key={kind} size="sm" variant="outline" onClick={() => add(kind)}>
                <Plus className="size-3.5" /> <k.icon className="size-3.5" /> {k.label}
              </Button>
            ))}
            <Button size="sm" onClick={() => setRareOpen(true)}>
              <Sparkles className="size-3.5" /> Itens raros
            </Button>
            <Button size="sm" variant="ghost" className="ml-auto" onClick={onUpload}>
              <Upload className="size-3.5" /> Importar
            </Button>
          </div>
        )}
      </section>

      {/* Filtros */}
      {items.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1">
            {FILTERS.map((f) => {
              const n = count(f);
              if (f.kinds && !n) return null;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", filter === f.id ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
                >
                  {f.label} <span className="opacity-70">{n}</span>
                </button>
              );
            })}
          </div>
          {!bag && (
            <label className="flex items-center gap-1.5 text-xs">
              <Switch checked={onlyEquipped} onCheckedChange={setOnlyEquipped} /> Só equipados
            </label>
          )}
          <DescToggle />
          <div className="ml-auto flex rounded-lg border p-0.5" role="group" aria-label="Exibição">
            {[
              ["grid", LayoutGrid, "Galeria"],
              ["list", List, "Lista"],
            ].map(([id, I, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                aria-pressed={view === id}
                title={label}
                className={cn("flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors", view === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                <I className="size-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
          {isEditMode && items.length > 1 && (
            <Button size="sm" variant={ordering ? "default" : "outline"} onClick={() => setOrdering((v) => !v)}>
              <ArrowUpDown className="size-3.5" /> Organizar
            </Button>
          )}
          {(items.length > 6 || q) && (
            <label className="relative">
              <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar item" className="h-8 w-44 rounded-lg border bg-background pl-7 pr-2 text-sm outline-none focus:border-primary" />
            </label>
          )}
        </div>
      )}
      {note && <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">{note}</p>}

      {/* Itens */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Nenhum item ainda.{isEditMode ? " Use os botões acima para adicionar armas, armaduras, escudos, acessórios e itens." : ""}
        </div>
      ) : ordering && isEditMode ? (
        <ReorderList items={items} t={t} setPlayer={setPlayer} onDone={() => setOrdering(false)} />
      ) : shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nenhum item com esse filtro.</p>
      ) : (
        <DragGallery
          items={shown.map((e) => ({ id: e.key, columns: e.item.gallery }))}
          view={view}
          enabled={isEditMode && shown.length > 1}
          onArrange={arrange}
          renderItem={(key) => {
            const e = shown.find((x) => x.key === key);
            const Comp = view === "list" ? ItemRow : ItemCard;
            return (
              <Comp
                entry={e}
                diff={diffs[e.key]}
                t={t}
                isEditMode={isEditMode}
                onToggle={() => toggle(e)}
                onEdit={locked ? undefined : () => edit(e.kind, e.index)}
                onDelete={locked ? undefined : () => remove(e.kind, e.index)}
                onQty={(n) => setQty(e.index, n)}
                onGive={isEditMode && itemAllies.length ? () => setGiving(e) : undefined}
              />
            );
          }}
        />
      )}


      <RareItemPicker open={rareOpen} onOpenChange={setRareOpen} player={player} setPlayer={setPlayer} />
      <GenericItemDialog
        materials={projectsAllowed(player)}
        open={!!itemDialog}
        onOpenChange={(v) => !v && setItemDialog(null)}
        initial={itemDialog?.index != null ? (player.items || [])[itemDialog.index] : null}
        onSave={saveItem}
      />
      <GiveItemDialog open={!!giving} onOpenChange={(v) => !v && setGiving(null)} entry={giving} player={player} setPlayer={setPlayer} allies={itemAllies} />
      <GiveZenitDialog open={givingZenit} onOpenChange={setGivingZenit} player={player} setPlayer={setPlayer} allies={zenitAllies} />
    </div>
  );
}
