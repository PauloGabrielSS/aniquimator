import React from "react";
import { currentText, infusionName } from "../../../libs/savedTexts";
import { Lock, Syringe, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { DAMAGE_TYPES } from "../../../libs/damageTypes";
import { TypeIcon } from "../stats/types";
import { HowItWorks, Md, PartTitle, RankLadder, RANK_LABELS } from "./TinkererParts";

/** Tipo de dano da infusão: a palavra em negrito ("se torna **gelo**"). */
export function infusionType(text) {
  const bold = [...String(text).toLowerCase().matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]);
  for (const w of bold) {
    const d = DAMAGE_TYPES.find((x) => x.key !== "physical" && x.re.test(w));
    if (d) return d;
  }
  return null;
}

export default function SpellTinkererInfusion({ infusion, onEdit, isEditMode }) {
  const { t } = useTranslate();
  const rank = infusion.rank || 1;
  const hidden = infusion.showInPlayerSheet === false;
  const effects = infusion.effects || [];

  return (
    <div className="tw flex flex-col gap-4">
      <HowItWorks>
        <Md>{t("When you successfully hit one or more targets with an attack, you may spend 2 Inventory Points to produce a special **infusion** and apply the corresponding effect to that attack (if the attack had the **multi** property, apply the effects of the infusion to each target).")}</Md>
        <Md className="mt-2">{t("You cannot apply more than one infusion to the same attack; producing and using an infusion are both part of the action you used to attack with the weapon.")}</Md>
      </HowItWorks>

      <RankLadder rank={rank} onEdit={onEdit} isEditMode={isEditMode} hidden={hidden} />

      <div className="flex items-center gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
        <Zap className="size-4" /> Ao acertar um ataque: gaste <b>2 PI</b> e aplique uma infusão (uma por ataque).
      </div>

      {RANK_LABELS.map((label, i) => {
        const r = i + 1;
        const list = effects.filter((e) => (e.infusionRank || 1) === r);
        if (!list.length) return null;
        const locked = r > rank;
        return (
          <div key={label} className="flex flex-col gap-2">
            <PartTitle
              icon={locked ? Lock : Syringe}
              locked={locked}
              right={locked && <span className="text-xs text-muted-foreground">Requer grau {label}</span>}
            >
              Infusões {label === "Básico" ? "básicas" : label === "Avançado" ? "avançadas" : "superiores"}
            </PartTitle>
            <div className={cn("grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2", locked && "opacity-45")}>
              {list.map((e, j) => {
                const text = currentText(e.effect, t);
                const d = infusionType(text);
                const color = d?.color;
                return (
                  <div
                    key={j}
                    className="flex flex-col gap-1.5 rounded-xl border bg-card p-3"
                    style={color ? { borderTop: `3px solid ${color}`, background: `linear-gradient(180deg, ${color}12, transparent 60%)` } : undefined}
                  >
                    <div className="flex items-center gap-2">
                      {d ? (
                        <span className="grid size-7 place-items-center rounded-lg [&_svg]:size-4" style={{ background: color + "22" }}>
                          <TypeIcon type={d.key} />
                        </span>
                      ) : (
                        <span className="grid size-7 place-items-center rounded-lg bg-primary/15 text-primary">
                          <Syringe className="size-4" />
                        </span>
                      )}
                      <span className="font-bold">{infusionName(e.name, t)}</span>
                      {d && (
                        <span className="ml-auto rounded-full px-1.5 py-px text-[0.6875rem] font-semibold" style={{ color, background: color + "1a" }}>
                          {d.label}
                        </span>
                      )}
                    </div>
                    <Md className="text-muted-foreground">{text}</Md>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
