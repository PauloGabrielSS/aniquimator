import React, { useMemo, useState } from "react";
import {
  Coins, Crosshair, Gem, Hand, Pencil, Plus, Search, Shield, ShieldHalf, Shirt, Sparkles, Sword, Swords, Trash2, Upload, Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { attrShort, normalizeCustom } from "../../../libs/playerEquipment";
import { derivePlayer } from "../../../libs/playerDerived";
import { TypeIcon } from "../stats/types";
import { damageType } from "../../../libs/damageTypes";

const KINDS = {
  weapon: { label: "Arma", plural: "Armas", icon: Sword, list: "weapons" },
  custom: { label: "Arma personalizada", plural: "Personalizadas", icon: Wrench, list: "customWeapons" },
  armor: { label: "Armadura", plural: "Armaduras", icon: Shirt, list: "armor" },
  shield: { label: "Escudo", plural: "Escudos", icon: ShieldHalf, list: "shields" },
  accessory: { label: "Acessório", plural: "Acessórios", icon: Gem, list: "accessories" },
};
const FILTERS = [
  { id: "all", label: "Tudo" },
  { id: "weapons", label: "Armas", kinds: ["weapon", "custom"] },
  { id: "armor", label: "Armaduras", kinds: ["armor"] },
  { id: "shield", label: "Escudos", kinds: ["shield"] },
  { id: "accessory", label: "Acessórios", kinds: ["accessory"] },
];

const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `${n}` : "");
const plain = (s) => String(s || "").replace(/\*\*/g, "").trim();

function handsOf(kind, item) {
  if (kind === "custom") return 2;
  if (kind === "weapon") return Number(item.hands) || 1;
  if (kind === "shield") return 1;
  return 0;
}

function dualShield(player) {
  return (player.classes || []).some((c) => (c.skills || []).some((s) => s.specialSkill === "Dual Shieldbearer" && s.currentLvl === 1));
}

/** Monta a lista única de itens, com índice na lista original. */
function allItems(player) {
  const out = [];
  Object.entries(KINDS).forEach(([kind, k]) =>
    (player[k.list] || []).forEach((item, index) => out.push({ kind, index, item }))
  );
  return out;
}

function Stat({ label, children, className }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md bg-muted/70 px-1.5 py-0.5 text-[11px]", className)}>
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold">{children}</span>
    </span>
  );
}

function TypeChip({ type }) {
  const d = damageType(type);
  if (!d) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[11px] font-semibold [&_svg]:size-3" style={{ color: d.color, borderColor: d.color + "70", background: d.color + "14" }}>
      <TypeIcon type={type} /> {d.label}
    </span>
  );
}

function ItemStats({ kind, item, t }) {
  if (kind === "weapon" || kind === "custom") {
    const w = kind === "custom" ? normalizeCustom(item) : item;
    return (
      <>
        <Stat label="Precisão">【{attrShort(w.att1)} + {attrShort(w.att2)}】{signed(Number(w.prec) || 0)}</Stat>
        <Stat label="Dano">【RA {signed(Number(w.damage) || 0) || "+0"}】</Stat>
        <TypeChip type={w.type || "physical"} />
        <Stat label="">{w.hands === 2 || kind === "custom" ? "Duas mãos" : "Uma mão"}</Stat>
        <Stat label="">{w.melee ? "Corpo a corpo" : "À distância"}</Stat>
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
  return null;
}

function ItemCard({ entry, t, isEditMode, onToggle, onEdit, onDelete }) {
  const { kind, item } = entry;
  const K = KINDS[kind];
  const Icon = kind === "weapon" && item.melee === false ? Crosshair : K.icon;
  const name = t(kind === "custom" ? normalizeCustom(item).name : item.name || "");
  const category = kind === "weapon" || kind === "custom" ? t(item.category || "") : kind === "armor" ? "Armadura" : kind === "shield" ? "Escudo" : "Acessório";
  const quality = plain(item.quality);
  const on = !!item.isEquipped;

  return (
    <article
      className={cn(
        "flex flex-col gap-2 rounded-xl border bg-card p-3 transition-colors",
        on ? "border-primary/60 bg-primary/5 shadow-[0_0_0_1px_var(--color-primary)]/10" : "hover:border-foreground/20"
      )}
    >
      <div className="flex items-start gap-3">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h4 className="truncate font-bold leading-tight">{name || K.label}</h4>
            {item.martial && <span className="shrink-0 rounded bg-amber-500/15 px-1 text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">Marcial</span>}
            {item.magicannon && <span className="shrink-0 rounded bg-primary/15 px-1 text-[10px] font-bold uppercase text-primary">Magicanhão</span>}
          </div>
          <p className="text-xs text-muted-foreground">
            {category}
            {item.cost ? ` · ${item.cost} z` : ""}
          </p>
        </div>
        {isEditMode ? (
          <label className="flex shrink-0 cursor-pointer flex-col items-center gap-0.5">
            <Switch checked={on} onCheckedChange={onToggle} aria-label={on ? "Desequipar" : "Equipar"} />
            <span className={cn("text-[10px] font-semibold uppercase", on ? "text-primary" : "text-muted-foreground")}>{on ? "Equipado" : "Guardado"}</span>
          </label>
        ) : (
          on && <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">Equipado</span>
        )}
      </div>
      <div className="flex flex-wrap gap-1">
        <ItemStats kind={kind} item={item} t={t} />
      </div>
      {quality && (
        <p className="flex gap-1.5 rounded-lg bg-muted/40 px-2 py-1.5 text-xs">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
          <span>{quality}</span>
        </p>
      )}
      {isEditMode && (
        <div className="mt-auto flex justify-end gap-1 border-t border-dashed pt-2">
          <Button size="sm" variant="ghost" onClick={onEdit}>
            <Pencil className="size-3.5" /> Editar
          </Button>
          <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-red-500" onClick={onDelete} aria-label="Remover">
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      )}
    </article>
  );
}

/**
 * Aba Equipamento: resumo (mãos, defesas, zênites), botões para adicionar e
 * a lista de todos os itens com equipar/guardar, editar e remover.
 * Equipar troca automaticamente o que estiver ocupando as mãos ou o espaço.
 */
export default function EquipmentInventory({ player, setPlayer, isEditMode, onAdd, onEdit, onDelete, onUpload }) {
  const { t } = useTranslate();
  const [filter, setFilter] = useState("all");
  const [onlyEquipped, setOnlyEquipped] = useState(false);
  const [q, setQ] = useState("");
  const [note, setNote] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const items = useMemo(() => allItems(player), [player]);
  const derived = useMemo(() => derivePlayer(player), [player]);
  const equipped = items.filter((e) => e.item.isEquipped);
  const handItems = equipped.filter((e) => handsOf(e.kind, e.item) > 0);
  const handSlots = [];
  handItems.forEach((e) => {
    for (let i = 0; i < handsOf(e.kind, e.item); i++) handSlots.push(e);
  });
  const armor = equipped.find((e) => e.kind === "armor");
  const accessory = equipped.find((e) => e.kind === "accessory");

  const toggle = (entry) => {
    const { kind, index, item } = entry;
    const want = !item.isEquipped;
    const swapped = [];
    setPlayer((p) => {
      const next = { ...p };
      const setEq = (list, i, v) => {
        next[list] = (next[list] || []).map((x, j) => (j === i ? { ...x, isEquipped: v } : x));
      };
      if (want) {
        const hands = handsOf(kind, item);
        if (hands > 0) {
          const cur = allItems(next).filter((e) => e.item.isEquipped && handsOf(e.kind, e.item) > 0);
          const used = cur.reduce((n, e) => n + handsOf(e.kind, e.item), 0);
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
      return next;
    });
    setNote(want && swapped.length ? `Guardado para liberar espaço: ${swapped.filter(Boolean).join(", ")}.` : null);
  };

  const kinds = FILTERS.find((f) => f.id === filter)?.kinds;
  const qq = q.trim().toLowerCase();
  const shown = items.filter(
    (e) =>
      (!kinds || kinds.includes(e.kind)) &&
      (!onlyEquipped || e.item.isEquipped) &&
      (!qq || String(e.item.name || "").toLowerCase().includes(qq) || plain(e.item.quality).toLowerCase().includes(qq))
  );
  const count = (f) => items.filter((e) => !f.kinds || f.kinds.includes(e.kind)).length;
  const zenit = player.info?.zenit ?? 0;

  return (
    <div className="tw flex flex-col gap-3">
      {/* Resumo */}
      <section data-slot="section-card" className="overflow-hidden rounded-2xl border bg-card">
        <header className="flex items-center gap-2.5 border-b border-primary/20 bg-primary/15 px-4 py-3 sm:px-5">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Swords className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold leading-tight">Equipamento</h2>
            <p className="text-xs text-muted-foreground">{items.length} ite{items.length === 1 ? "m" : "ns"} · {equipped.length} equipado{equipped.length === 1 ? "" : "s"}</p>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
            <Coins className="size-3.5" /> {zenit} z
          </span>
        </header>
        <div className="grid gap-3 p-4 sm:grid-cols-[1.4fr_1fr] sm:px-5">
          {/* Mãos e espaços */}
          <div className="grid grid-cols-2 gap-2">
            {[0, 1].map((i) => {
              const e = handSlots[i];
              const same = i === 1 && e && e === handSlots[0];
              return (
                <div key={i} className={cn("flex min-h-16 flex-col justify-center rounded-xl border-2 border-dashed px-3 py-2", e && "border-solid border-primary/40 bg-primary/5")}>
                  <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                    <Hand className={cn("size-3", i === 0 && "-scale-x-100")} /> Mão {i === 0 ? "principal" : "secundária"}
                  </span>
                  <span className={cn("truncate text-sm font-semibold", !e && "text-muted-foreground")}>
                    {e ? (same ? "↳ (duas mãos)" : t(e.kind === "custom" ? normalizeCustom(e.item).name : e.item.name || "")) : "Livre"}
                  </span>
                </div>
              );
            })}
            {[["Armadura", armor, Shirt], ["Acessório", accessory, Gem]].map(([label, e, I]) => (
              <div key={label} className={cn("flex min-h-12 flex-col justify-center rounded-xl border-2 border-dashed px-3 py-2", e && "border-solid border-primary/40 bg-primary/5")}>
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  <I className="size-3" /> {label}
                </span>
                <span className={cn("truncate text-sm font-semibold", !e && "text-muted-foreground")}>{e ? t(e.item.name || "") : "Nenhum"}</span>
              </div>
            ))}
          </div>
          {/* Defesas */}
          <div className="grid grid-cols-3 gap-2">
            {[["DEF", derived.def?.value, Shield], ["DEF M", derived.mdef?.value, Sparkles], ["Inic.", derived.init?.value, Swords]].map(([label, v, I]) => (
              <div key={label} className="flex flex-col items-center justify-center rounded-xl border bg-muted/30 p-2">
                <I className="size-4 text-muted-foreground" />
                <span className="text-2xl font-black tabular-nums">{v ?? "—"}</span>
                <span className="text-[10px] font-bold uppercase text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>
        {isEditMode && (
          <div className="flex flex-wrap items-center gap-1.5 border-t px-4 py-3 sm:px-5">
            <span className="mr-1 text-xs font-semibold uppercase text-muted-foreground">Adicionar</span>
            {Object.entries(KINDS).map(([kind, k]) => (
              <Button key={kind} size="sm" variant="outline" onClick={() => onAdd(kind)}>
                <Plus className="size-3.5" /> <k.icon className="size-3.5" /> {k.label}
              </Button>
            ))}
            <Button size="sm" variant="ghost" className="ml-auto" onClick={onUpload}>
              <Upload className="size-3.5" /> Importar JSON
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
          <label className="flex items-center gap-1.5 text-xs">
            <Switch checked={onlyEquipped} onCheckedChange={setOnlyEquipped} /> Só equipados
          </label>
          {items.length > 6 && (
            <label className="relative ml-auto">
              <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar item" className="h-8 w-44 rounded-lg border bg-background pl-7 pr-2 text-sm outline-none focus:border-primary" />
            </label>
          )}
        </div>
      )}
      {note && <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">{note}</p>}

      {/* Itens */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Nenhum item ainda.{isEditMode ? " Use os botões acima para adicionar armas, armaduras, escudos e acessórios." : ""}
        </div>
      ) : shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nenhum item com esse filtro.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] items-start gap-2">
          {shown.map((e) => (
            <ItemCard
              key={`${e.kind}-${e.index}`}
              entry={e}
              t={t}
              isEditMode={isEditMode}
              onToggle={() => toggle(e)}
              onEdit={() => onEdit(e.kind, e.index)}
              onDelete={() => setConfirm(e)}
            />
          ))}
        </div>
      )}

      <AlertDialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        <AlertDialogContent className="tw">
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {confirm?.item?.name ? t(confirm.item.name) : "item"}?</AlertDialogTitle>
            <AlertDialogDescription>O item sai da ficha. Isso não pode ser desfeito.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={() => {
                onDelete(confirm.kind, confirm.index);
                setConfirm(null);
              }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
