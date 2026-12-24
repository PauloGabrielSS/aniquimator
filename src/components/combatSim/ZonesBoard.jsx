import React, { useState } from "react";
import { EyeOff, Plus, Skull, Trash2, UserRound, X } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { SPRING } from "@/lib/motion";

// Zonas do campo de batalha (Fabula Ultima usa zonas, não quadradinhos).
// zones = [{ id, name, tokens: ["pc:<id>" | <chave do NPC>] }]
// tokens = [{ key, name, side: "pc" | "npc", down?, hidden?, active? }]
// O mestre arrasta as fichas entre as zonas (ou toca na ficha e depois na zona).

const zid = () => `z${Date.now().toString(36)}${Math.random().toString(36).slice(2, 4)}`;
export const MAX_ZONES = 8;

function Chip({ t, zone, selected, editable, onPick }) {
  const Icon = t.side === "pc" ? UserRound : t.down ? Skull : null;
  return (
    <motion.button
      layout="position"
      layoutId={`token-${t.key}`}
      layoutDependency={zone} // só anima quando muda de zona, não quando a página empurra
      transition={SPRING}
      type="button"
      draggable={editable}
      disabled={!editable}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/aniq-token", t.key);
        e.dataTransfer.effectAllowed = "move";
      }}
      onClick={(e) => (e.stopPropagation(), onPick?.(t.key))}
      aria-pressed={editable ? selected : undefined}
      title={editable ? "Arraste para outra zona, ou toque e depois toque na zona" : undefined}
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium disabled:cursor-default",
        t.side === "pc" ? "border-sky-500/40 bg-sky-500/12 text-sky-800 dark:text-sky-200" : "border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200",
        t.down && "opacity-50",
        t.hidden && "border-dashed",
        t.active && "ring-2 ring-emerald-500",
        selected && "ring-2 ring-primary",
        editable && "cursor-grab transition-transform duration-100 active:scale-95"
      )}
    >
      {Icon && <Icon className="size-3 shrink-0" />}
      {t.hidden && <EyeOff className="size-3 shrink-0" aria-label="escondido dos jogadores" />}
      <span className="truncate">{t.name}</span>
    </motion.button>
  );
}

export default function ZonesBoard({ zones = [], tokens = [], editable = false, onChange, tv = false }) {
  const [picked, setPicked] = useState(null);
  const [name, setName] = useState("");
  const byKey = new Map(tokens.map((t) => [t.key, t]));
  const placed = new Set(zones.flatMap((z) => z.tokens));
  const loose = tokens.filter((t) => !placed.has(t.key));
  const moveTo = (key, zoneId) => {
    const next = zones.map((z) => ({ ...z, tokens: z.tokens.filter((k) => k !== key) }));
    onChange(zoneId ? next.map((z) => (z.id === zoneId ? { ...z, tokens: [...z.tokens, key] } : z)) : next);
    setPicked(null);
  };
  const dropProps = (zoneId) =>
    editable
      ? {
          onDragOver: (e) => e.dataTransfer.types.includes("text/aniq-token") && e.preventDefault(),
          onDrop: (e) => {
            const key = e.dataTransfer.getData("text/aniq-token");
            if (key) moveTo(key, zoneId);
          },
          onClick: () => picked && moveTo(picked, zoneId),
        }
      : {};
  const addZone = (e) => {
    e.preventDefault();
    if (!name.trim() || zones.length >= MAX_ZONES) return;
    onChange([...zones, { id: zid(), name: name.trim().slice(0, 30), tokens: [] }]);
    setName("");
  };
  if (!editable && !zones.length) return null;
  return (
    <LayoutGroup>
    <div className={cn("flex flex-col gap-2", tv && "gap-3")}>
      <div className={cn("grid gap-2", tv ? "grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]" : "grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]")}>
        {zones.map((z) => {
          const list = z.tokens.map((k) => byKey.get(k)).filter(Boolean);
          return (
            <section key={z.id} {...dropProps(z.id)} aria-label={`Zona ${z.name}`} className={cn("flex min-h-16 flex-col gap-1.5 rounded-xl border bg-card p-2", picked && "cursor-pointer border-primary/60 bg-primary/5", tv && "min-h-24 border-white/15 bg-white/5 p-3")}>
              <header className="flex items-center gap-1">
                {editable ? (
                  <input
                    value={z.name}
                    maxLength={30}
                    aria-label="Nome da zona"
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => onChange(zones.map((x) => (x.id === z.id ? { ...x, name: e.target.value } : x)))}
                    className="min-w-0 flex-1 rounded-md bg-transparent px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground outline-none focus:bg-muted"
                  />
                ) : (
                  <h4 className={cn("m-0 min-w-0 flex-1 truncate text-xs font-semibold uppercase tracking-wide text-muted-foreground", tv && "text-base text-white/70")}>{z.name}</h4>
                )}
                {editable && (
                  <button type="button" aria-label={`Excluir a zona ${z.name}`} onClick={(e) => (e.stopPropagation(), onChange(zones.filter((x) => x.id !== z.id)))} className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted">
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </header>
              <div className={cn("flex flex-wrap gap-1", tv && "gap-2 text-lg")}>
                {list.map((t) => <Chip key={t.key} t={t} zone={z.id} editable={editable} selected={picked === t.key} onPick={(k) => setPicked(picked === k ? null : k)} />)}
                {!list.length && <span className="text-[0.6875rem] text-muted-foreground/70">vazia</span>}
              </div>
            </section>
          );
        })}
      </div>
      {editable && (
        <div className="flex flex-wrap items-center gap-2">
          {loose.length > 0 && (
            <div {...dropProps(null)} className={cn("flex min-w-0 flex-1 flex-wrap items-center gap-1 rounded-xl border border-dashed p-2", picked && "cursor-pointer border-primary/60")} aria-label="Fora das zonas">
              <span className="mr-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-muted-foreground">Fora das zonas</span>
              {loose.map((t) => <Chip key={t.key} t={t} zone="fora" editable selected={picked === t.key} onPick={(k) => setPicked(picked === k ? null : k)} />)}
            </div>
          )}
          {picked && placed.has(picked) && (
            <button type="button" onClick={() => moveTo(picked, null)} className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs hover:bg-muted"><X className="size-3.5" /> Tirar da zona</button>
          )}
          {zones.length < MAX_ZONES && (
            <form onSubmit={addZone} className="flex items-center gap-1">
              <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder={zones.length ? "Nova zona" : "Primeira zona (ex.: Ponte)"} aria-label="Nome da nova zona" className="h-8 w-52 rounded-lg border bg-background px-2 text-sm" />
              <button type="submit" disabled={!name.trim()} aria-label="Criar zona" className="grid size-8 place-items-center rounded-lg border hover:bg-muted disabled:opacity-50"><Plus className="size-4" /></button>
            </form>
          )}
        </div>
      )}
    </div>
    </LayoutGroup>
  );
}


/** Fichas das zonas na visão dos jogadores. */
export function zoneTokens(battle, chars) {
  const t = battle.turn || {};
  return [
    ...(battle.party || []).filter((m) => chars.has(m.id)).map((m) => ({ key: `pc:${m.id}`, name: chars.get(m.id)?.name || "Aliado", side: "pc", active: t.pc === m.id })),
    ...(battle.npcs || []).map((n) => ({ key: n.key, name: n.name, side: "npc", down: n.state === "down", active: t.npc === n.key })),
  ];
}
