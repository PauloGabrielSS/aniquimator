import React, { useMemo, useState } from "react";
import { MapPin, UserRound, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useGroups } from "@local-db/groups";
import { useTable } from "@local-db/table";
import { normName } from "@/libs/bondsGraph";

const KINDS = [
  ["pc", "Personagens", UserRound],
  ["npc", "NPCs", Users],
  ["place", "Locais", MapPin],
];

// Só endereço curto vira imagem automática: data URL pesada não vai para dentro do Laço.
const smallImg = (v) => (typeof v === "string" && v && v.length < 2000 ? v : undefined);

/** O que já existe nas mesas desta ficha: personagens, NPCs e locais da Wiki. */
export function useBondSuggestions(player) {
  const { groups } = useGroups();
  const mine = useMemo(() => groups.filter((g) => (player?.groups || []).includes(g.id)), [groups, player?.groups]);
  const table = useTable(mine[0]?.id);
  return useMemo(() => {
    const out = [];
    const seen = new Set();
    const push = (it) => {
      const k = it.kind + normName(it.name);
      if (!it.name || seen.has(k)) return;
      seen.add(k);
      out.push(it);
    };
    for (const g of mine) {
      for (const c of g.characters || []) if (c?.id && c.id !== player?.id) push({ kind: "pc", name: c.name || "", img: smallImg(c.info?.imgurl) });
      // NPC oculto aparece só para o mestre e não leva a imagem.
      for (const n of g.npcs || []) if (n?.name && (n.shown || g.isOwner)) push({ kind: "npc", name: n.name, img: n.shown ? smallImg(n.img) : undefined });
    }
    const master = !!mine[0]?.isOwner;
    for (const p of table?.wiki || []) if (p?.kind === "place" && (master || p.revealed)) push({ kind: "place", name: p.title });
    return out;
  }, [mine, table, player?.id]);
}

/** Campo do nome do Laço com sugestões da mesa. Ao escolher um personagem ou NPC, a imagem vem junto. */
export default function BondNameInput({ value, readOnly, suggestions, onChange, onPick }) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const q = normName(value);
  const list = useMemo(
    () => suggestions.filter((s) => normName(s.name) !== q && (!q || normName(s.name).includes(q))).slice(0, 8),
    [suggestions, q]
  );
  const shown = open && !readOnly && list.length > 0;
  const choose = (s) => {
    onPick(s);
    setOpen(false);
  };
  return (
    <div className="relative min-w-0 flex-1">
      <Input
        value={value}
        readOnly={readOnly}
        maxLength={50}
        placeholder="Com quem? (pessoa, grupo, ideal)"
        aria-label="Nome do laço"
        role="combobox"
        aria-expanded={shown}
        aria-autocomplete="list"
        autoComplete="off"
        onChange={(e) => (onChange(e.target.value), setOpen(true), setCursor(0))}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (!shown) return;
          if (e.key === "ArrowDown") (e.preventDefault(), setCursor((c) => (c + 1) % list.length));
          else if (e.key === "ArrowUp") (e.preventDefault(), setCursor((c) => (c - 1 + list.length) % list.length));
          else if (e.key === "Enter") (e.preventDefault(), choose(list[cursor] || list[0]));
          else if (e.key === "Escape") setOpen(false);
        }}
        className="h-9 w-full font-medium"
      />
      {shown && (
        <ul role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 list-none overflow-auto rounded-xl border bg-popover p-1 shadow-lg">
          {KINDS.map(([kind, label, Icon]) => {
            const items = list.filter((s) => s.kind === kind);
            if (!items.length) return null;
            return (
              <li key={kind} role="presentation">
                <div className="px-2 pb-0.5 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
                {items.map((s) => (
                  <div
                    key={kind + s.name}
                    role="option"
                    aria-selected={list[cursor] === s}
                    // mouseDown, não click: o campo perderia o foco antes e fecharia a lista.
                    onMouseDown={(e) => (e.preventDefault(), choose(s))}
                    className={cn("flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm", list[cursor] === s ? "bg-muted" : "hover:bg-muted/60")}
                  >
                    {s.img ? <img src={s.img} alt="" className="size-6 shrink-0 rounded-full object-cover" /> : <Icon className="size-4 shrink-0 text-muted-foreground" />}
                    <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  </div>
                ))}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
