import React from "react";
import { Bot, Crosshair, Lock, Orbit } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { HowItWorks, Md, RankLadder, RANK_LABELS } from "./TinkererParts";

/** Converte a linha "* Nome | Precisão: … | Dano: … | …" em ficha de arma. */
function WeaponLine({ text }) {
  const parts = String(text).replace(/^\s*\*\s*/, "").replace(/\*+\s*$/, "").split("|").map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) return <Md>{text}</Md>;
  const [name, ...rest] = parts;
  return (
    <div className="rounded-lg border bg-muted/40 p-2.5">
      <div className="mb-1.5 font-bold">{name}</div>
      <div className="flex flex-wrap gap-1.5">
        {rest.map((p, i) => {
          const [k, v] = p.includes(":") ? p.split(/:(.+)/) : [null, p];
          return (
            <span key={i} className="rounded-md border bg-background px-2 py-0.5 text-xs">
              {k && <span className="text-muted-foreground">{k.trim()}: </span>}
              <b>{(v || "").trim()}</b>
            </span>
          );
        })}
      </div>
    </div>
  );
}

const TIERS = [
  { icon: Bot, title: "Magitech Override", keys: ["MagitechOverride_desc"], tag: "Ação · 10 PM" },
  { icon: Crosshair, title: "Magicannon", keys: ["Magicannon_desc1", "Magicannon_desc2"], tag: "Inventário · 3 PI" },
  { icon: Orbit, title: "Magispheres", keys: ["Magispheres_desc1", "Magispheres_desc2", "Magispheres_desc3"], tag: "Inventário · 2 PI" },
];

export default function SpellTinkererMagitech({ magitech, onEdit, isEditMode }) {
  const { t } = useTranslate();
  const rank = magitech.rank || 1;
  const hidden = magitech.showInPlayerSheet === false;

  return (
    <div className="tw flex flex-col gap-4">
      <HowItWorks>
        <p className="text-sm">
          Cada grau de Tecnomagia libera uma habilidade nova e mantém as anteriores. As Magisferas usam os feitiços que
          você adicionar abaixo, marcados como magisfera.
        </p>
      </HowItWorks>

      <RankLadder rank={rank} onEdit={onEdit} isEditMode={isEditMode} hidden={hidden} />

      <ol className="relative flex flex-col gap-3 border-l-2 border-primary/30 pl-5">
        {TIERS.map((tier, i) => {
          const locked = i + 1 > rank;
          const Icon = locked ? Lock : tier.icon;
          return (
            <li key={tier.title} className={cn("relative", locked && "opacity-50")}>
              <span
                className={cn(
                  "absolute -left-[33px] top-2 grid size-7 place-items-center rounded-full border-2",
                  locked ? "border-border bg-muted text-muted-foreground" : "border-primary bg-primary text-primary-foreground"
                )}
              >
                <Icon className="size-3.5" />
              </span>
              <div className="flex flex-col gap-2 rounded-xl border bg-card p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">{RANK_LABELS[i]}</span>
                  <span className="text-base font-bold">{t(tier.title)}</span>
                  <span className="ml-auto rounded-full bg-primary/10 px-2 py-0.5 text-[0.6875rem] font-semibold text-primary">{tier.tag}</span>
                </div>
                {locked ? (
                  <p className="text-xs text-muted-foreground">Disponível no grau {RANK_LABELS[i]}.</p>
                ) : (
                  tier.keys.map((k) => {
                    const text = t(k);
                    return text.trim().startsWith("*") && text.includes("|") ? (
                      <WeaponLine key={k} text={text} />
                    ) : (
                      <Md key={k} className="text-muted-foreground">{text}</Md>
                    );
                  })
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
