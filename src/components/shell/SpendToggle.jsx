import React from "react";
import { Droplet, Heart, Boxes } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePools } from "./CardArt";
import Vial from "./Vial";

const KIND = {
  mp: { color: "var(--aq-mp, #0284c7)", icon: Droplet, unit: "PM" },
  ip: { color: "var(--aq-ip, #059669)", icon: Boxes, unit: "PI" },
  hp: { color: "var(--aq-hp, #e11d48)", icon: Heart, unit: "PV" },
};

/**
 * Interruptor "Gastar PM/PI": ligado na cor do recurso (PM azul, PI verde),
 * bolinha pequena; desligado, o texto fica apagado. No topo dos cards da ficha no PC vira um
 * frasco com o quanto resta: clicar esvazia, e nada é gasto.
 */
export default function SpendToggle({ checked, onChange, kind = "mp", amount, have, label, className }) {
  const k = KIND[kind] || KIND.mp;
  const Icon = k.icon;
  const pool = usePools()?.[kind];
  if (pool) {
    const now = have ?? pool.current ?? 0;
    const what = label || `Gastar ${k.unit}`;
    return (
      <button
        type="button"
        role="switch"
        aria-checked={!!checked}
        aria-label={`${what} (tem ${now} de ${pool.max ?? 0})`}
        title={checked ? `${what}: clique para usar sem gastar` : `${k.unit} livre: clique para voltar a gastar`}
        onClick={() => onChange(!checked)}
        className={cn("flex items-center gap-1.5 rounded-xl py-0.5 pl-1 pr-2 text-left outline-none transition-[background-color,scale] hover:bg-foreground/5 active:scale-95 focus-visible:ring-2 focus-visible:ring-ring", className)}
      >
        <Vial part={pool.max ? now / pool.max : 0} color={k.color} on={!!checked} className="h-11 w-9 shrink-0" />
        <span className="min-w-9 leading-tight">
          <span className={cn("block text-base font-bold tabular-nums", !checked && "text-sm text-muted-foreground")}>{checked ? now : "livre"}</span>
          <span className="block whitespace-nowrap text-xs text-muted-foreground">{k.unit}{checked && amount != null ? `, gasta ${amount}` : ""}</span>
        </span>
      </button>
    );
  }
  return (
    <label className={cn("inline-flex min-h-7 cursor-pointer select-none items-center gap-1.5 text-xs", className)}>
      <button
        type="button"
        role="switch"
        aria-checked={!!checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-4 w-7 shrink-0 after:absolute after:-inset-2 after:content-[''] rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50", !checked && "bg-muted-foreground/30")}
        style={checked ? { background: k.color } : undefined}
      >
        <span
          className={cn("absolute left-[3px] top-[3px] size-2.5 rounded-full bg-white shadow-sm transition-transform duration-200", checked && "translate-x-3")}
        />
      </button>
      <span className={cn("flex items-center gap-1 whitespace-nowrap transition-colors duration-200", checked ? "text-foreground" : "text-muted-foreground/50")}>
        <Icon className="size-3.5" style={{ color: checked ? k.color : undefined }} />
        {label || `Gastar${amount != null ? ` ${amount}` : ""} ${k.unit}`}
        {have != null && <span className={checked ? "text-muted-foreground" : ""}>(tem {have})</span>}
      </span>
    </label>
  );
}
