import VitalIcon from "@/components/shell/VitalIcon";
import React from "react";
import { cn } from "@/lib/utils";
import { useCombatView } from "@/lib/combatView";
import { TrailFill } from "../../battle/HitFx";

const VITAL = { PV: "hp", PM: "mp", PI: "ip" };

/** Barra de PV, PM ou PI de uma linha da ordem. Com onClick, abre a janela de dano e cura. */
export default function MiniBar({ icon: Icon, value, max, color, onClick, label, alert, className }) {
  // Barra de saúde (Configurações do painel): completa, reduzida (barra curta, que encolhe mais se faltar espaço) ou só números.
  const mode = useCombatView().health;
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const inner = (
    <>
      {VITAL[label] ? <VitalIcon kind={VITAL[label]} value={value} max={max} color={color} className="size-3.5" /> : <Icon className="size-3.5 shrink-0" style={{ color }} />}
      {mode !== "numbers" && (
        <span className={cn("h-2 min-w-6 flex-1 overflow-hidden rounded-full bg-muted", onClick && "group-hover/bar:bg-background")}>
          <TrailFill pct={pct} color={color} />
        </span>
      )}
      <span className={cn("shrink-0 text-xs font-semibold tabular-nums", alert)}>
        {value}
        <span className="font-normal text-muted-foreground">/{max}</span>
      </span>
    </>
  );
  // Reduzida: a linha toda fica com no máximo 10 rem (e encolhe mais se o bloco for estreito).
  const box = cn("flex min-w-0 items-center gap-1.5 rounded-md px-1 py-0.5 text-left", mode === "numbers" ? "flex-initial" : "flex-1", className, mode === "short" && "max-w-[10rem]", mode === "numbers" && "min-w-0");
  if (!onClick) return <span className={box} title={`${label}: ${value}/${max}`}>{inner}</span>;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(box, "group/bar hover:bg-muted")}
      title={`${label}: ${value}/${max} · clique para causar dano ou curar`}
    >
      {inner}
    </button>
  );
}
