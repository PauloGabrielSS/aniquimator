import React from "react";
import { Droplet, Heart, Boxes } from "lucide-react";
import { cn } from "@/lib/utils";

const KIND = {
  mp: { color: "var(--aq-mp, #0284c7)", icon: Droplet, unit: "PM" },
  ip: { color: "var(--aq-ip, #059669)", icon: Boxes, unit: "PI" },
  hp: { color: "var(--aq-hp, #e11d48)", icon: Heart, unit: "PV" },
};

/**
 * Interruptor "Gastar PM/PI": ligado na cor do recurso (PM azul, PI verde),
 * bolinha pequena; desligado, o texto fica apagado.
 */
export default function SpendToggle({ checked, onChange, kind = "mp", amount, have, label, className }) {
  const k = KIND[kind] || KIND.mp;
  const Icon = k.icon;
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
