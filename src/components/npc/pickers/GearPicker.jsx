import React, { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { GiAbdominalArmor, GiBreastplate, GiCloak, GiLamellar, GiLeatherVest, GiMagicShield, GiMetalPlate, GiRobe, GiRoundShield, GiShield, GiShirt, GiSleevelessTop } from "react-icons/gi";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// Ícones do game-icons (os mesmos das armas), pela posição na lista de equip.js.
const ARMOR_ICONS = [GiShirt, GiCloak, GiSleevelessTop, GiLeatherVest, GiRobe, GiLamellar, GiBreastplate, GiAbdominalArmor, GiMetalPlate];
const SHIELD_ICONS = [GiShield, GiRoundShield, GiMagicShield];

/** O que o item dá, em etiquetas curtas. */
export function gearStats(item) {
  if (!item) return [];
  const out = [];
  if (Number(item.def) > 0) out.push({ k: `DEF ${item.def}`, tone: "sky", long: `DEF fixa ${item.def} (no lugar do dado de DES)` });
  if (Number(item.defbonus)) out.push({ k: `DEF +${item.defbonus}`, tone: "sky", long: `+${item.defbonus} na DEF` });
  if (Number(item.mdefbonus)) out.push({ k: `DEF M +${item.mdefbonus}`, tone: "violet", long: `+${item.mdefbonus} na DEF M.` });
  if (Number(item.init)) out.push({ k: `Inic ${item.init > 0 ? "+" : ""}${item.init}`, tone: item.init < 0 ? "rose" : "emerald", long: `${item.init > 0 ? "+" : ""}${item.init} na Iniciativa` });
  return out;
}
const TONE = { sky: "bg-sky-500/15 text-sky-700 dark:text-sky-300", violet: "bg-violet-500/15 text-violet-700 dark:text-violet-300", rose: "bg-rose-500/15 text-rose-700 dark:text-rose-300", emerald: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" };
const Pills = ({ item }) => (
  <span className="flex flex-wrap gap-1">
    {gearStats(item).map((s) => <span key={s.k} className={cn("rounded px-1.5 py-px text-[0.625rem] font-semibold tabular-nums", TONE[s.tone])}>{s.k}</span>)}
  </span>
);

/** Armadura ou escudo: lista com ícone e o que cada um oferece; passar o mouse mostra o detalhe embaixo. */
export default function GearPicker({ kind, list, value, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(null);
  const icons = kind === "shield" ? SHIELD_ICONS : ARMOR_ICONS;
  const iconOf = (name) => icons[list.findIndex((x) => x.name === name)] || (kind === "shield" ? GiShield : GiChestArmorFallback);
  const cur = value?.name ? value : list[0];
  const custom = value?.name && !list.some((x) => x.name === value.name) ? [value] : [];
  const CurIcon = iconOf(cur.name);
  const shown = hover || cur;
  const words = gearStats(shown).map((s) => s.long);
  return (
    <Popover open={open} onOpenChange={(o) => (setOpen(o), !o && setHover(null))}>
      <PopoverTrigger asChild>
        <button type="button" disabled={disabled} className="flex min-h-10 w-full items-center gap-2 rounded-md border bg-background px-2.5 py-1.5 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50">
          <CurIcon className="size-5 shrink-0 text-primary" />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate font-medium">{cur.name}{cur.martial ? <span className="ml-1 text-[0.625rem] font-semibold uppercase text-amber-600 dark:text-amber-400">marcial</span> : null}</span>
            <Pills item={cur} />
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="tw w-[min(24rem,calc(100vw-2rem))] p-1.5">
        <div role="listbox" aria-label={kind === "shield" ? "Escudo" : "Armadura"} className="flex max-h-72 flex-col overflow-y-auto" onMouseLeave={() => setHover(null)}>
          {[...custom, ...list].map((x) => {
            const I = iconOf(x.name);
            const on = x.name === cur.name;
            return (
              <button key={x.name} type="button" role="option" aria-selected={on} onMouseEnter={() => setHover(x)} onFocus={() => setHover(x)} onClick={() => (onChange(x), setOpen(false))} className={cn("flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-accent focus-visible:bg-accent", on && "bg-primary/10")}>
                <I className={cn("size-5 shrink-0", on ? "text-primary" : "text-muted-foreground")} />
                <span className="min-w-0 flex-1 truncate">{x.name}{x.martial ? <span className="ml-1 text-[0.625rem] font-semibold uppercase text-amber-600 dark:text-amber-400">marcial</span> : null}</span>
                <Pills item={x} />
                {on && <Check className="size-3.5 shrink-0 text-primary" />}
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 rounded-md bg-muted/60 px-2.5 py-1.5 text-xs">
          <p className="m-0 font-semibold">{shown.name}</p>
          <p className="m-0 text-muted-foreground">{words.length ? words.join(" · ") : "Não muda as defesas."}{shown.martial ? " · equipamento marcial" : ""}{Number(shown.cost) ? ` · ${shown.cost} z` : ""}</p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
const GiChestArmorFallback = GiLamellar;
