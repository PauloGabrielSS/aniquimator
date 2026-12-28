import React, { useRef } from "react";
import { Crown, Skull, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import VillainFire from "../VillainFire";

// Tipos de vilão (Pontos Ultima: 5, 10 e 15). Cada um com a sua cor; o escolhido brilha, e o Supremo pega fogo.
const TIERS = [
  { id: "", label: "Nenhum", hint: "NPC comum", icon: UserRound, tone: "text-muted-foreground", ring: "border-foreground/25 bg-muted/40", glow: "rgb(127 127 127 / 0.25)" },
  { id: "minor", label: "Menor", hint: "5 Pontos Ultima", icon: Crown, crowns: 1, tone: "text-amber-700 dark:text-amber-400", ring: "border-amber-500/70 bg-amber-500/10", glow: "rgb(245 158 11 / 0.45)" },
  { id: "major", label: "Maior", hint: "10 Pontos Ultima", icon: Crown, crowns: 2, tone: "text-orange-700 dark:text-orange-400", ring: "border-orange-500/70 bg-orange-500/10", glow: "rgb(249 115 22 / 0.5)" },
  { id: "supreme", label: "Supremo", hint: "15 Pontos Ultima", icon: Skull, crowns: 3, tone: "text-rose-700 dark:text-rose-400", ring: "border-rose-500/70 bg-rose-500/12", glow: "rgb(168 56 235 / 0.55)" },
];
export const villainTone = (v) => TIERS.find((x) => x.id === (v || ""));

/** Tipo de vilão em cartões. Ao escolher, a coroa salta, o cartão brilha na cor do tipo e um reflexo passa. */
export default function VillainPicker({ value = "", onChange }) {
  const picked = useRef(false); // o efeito só toca quando a pessoa escolhe, não ao abrir a página
  return (
    <div className="grid grid-cols-2 gap-x-1.5 gap-y-4 sm:grid-cols-4" role="radiogroup" aria-label="Tipo de vilão">
      {TIERS.map((v) => {
        const on = (value || "") === v.id;
        return (
          <div key={v.id} className="relative grid">
          <button
            key={on && picked.current ? `${v.id}-on` : v.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => ((picked.current = true), onChange(v.id))}
            style={{ "--vg": v.glow }}
            className={cn(
              "relative flex min-h-16 flex-col items-start justify-center gap-0.5 overflow-hidden rounded-xl border px-3 py-2 text-left outline-none transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring/50",
              on ? v.ring : "bg-background hover:bg-accent",
              on && picked.current && "aq-villain-on",
              on && !picked.current && "shadow-[0_0_10px_0_var(--vg)]"
            )}
          >
            {on && <span aria-hidden="true" className="aq-villain-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent" style={{ translate: "-120% 0" }} />}
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <span className={cn("aq-villain-crown inline-flex", on ? v.tone : "text-muted-foreground")}>
                <v.icon className="size-4" />
              </span>
              {v.label}
            </span>
            <span className="flex items-center gap-1 text-[0.6875rem] text-muted-foreground">
              {v.crowns ? Array.from({ length: v.crowns }, (_, i) => <span key={i} className={cn("size-1.5 rounded-full", on ? "bg-current " + v.tone : "bg-muted-foreground/40")} />) : null}
              <span className="ml-0.5">{v.hint}</span>
            </span>
          </button>
          {on && v.id === "supreme" && <VillainFire top={24} side={7} base={5} ignite={picked.current} />}
          </div>
        );
      })}
    </div>
  );
}
