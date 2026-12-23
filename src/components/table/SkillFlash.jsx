import React, { useEffect, useState } from "react";
import { Crown } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { readableOn } from "@/theme/build";
import { onFlash } from "@/local-db/flashes";
import { toast } from "@/components/shell/toast";
import { SkillIcon } from "@/libs/skillIcons";
import { SkillStars } from "../player/classes/PlayerClassCard";
import { Markdown } from "../shell/MarkdownField";
import TargetBadges from "../player/TargetBadges";

/** Cartão de uma habilidade mostrada à mesa: abre no meio da tela e some ao fechar. */
export function SkillCardView({ card }) {
  const color = card.heroic ? "#d97706" : card.color || null;
  const tint = color || "var(--primary)";
  return (
    <>
      <div className="flex items-center gap-4 px-6 pb-5 pt-6 pr-12" style={{ background: `color-mix(in oklab, ${tint} 18%, transparent)` }}>
        <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-background shadow-sm" style={{ color: tint }}>
          <SkillIcon skillName={card.icon || card.name} fallback={card.heroic ? Crown : undefined} className="size-9 opacity-100" />
        </span>
        <span className="min-w-0">
          {card.by && <span className="block text-xs font-medium text-muted-foreground">{card.by} mostrou à mesa</span>}
          <DialogTitle className="text-xl font-semibold leading-tight">{card.name}</DialogTitle>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            {card.heroic ? (
              <span className="flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-amber-950">
                <Crown className="size-3" /> Heroica
              </span>
            ) : (
              card.cls && (
                <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold" style={color ? { background: color, color: readableOn(color) } : undefined}>
                  {card.cls}
                </span>
              )
            )}
            {!card.heroic && card.lvl > 0 && <SkillStars current={card.lvl} max={Math.max(card.lvl, card.max || 1)} size="size-3.5" />}
          </span>
        </span>
      </div>
      <div className="aq-scroll-fade max-h-[55dvh] overflow-y-auto px-6 py-5">
        <span className="mb-3 flex flex-wrap items-center gap-2">
          <TargetBadges targets={Object.fromEntries((card.targets || []).map((k) => [k, true]))} labeled />
          {card.limit && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">{card.limit}</span>}
        </span>
        {card.text ? <Markdown terms className="text-foreground/90">{card.text}</Markdown> : <p className="text-sm text-muted-foreground">Sem descrição.</p>}
      </div>
    </>
  );
}

/** Recebe os cartões da mesa: um aviso por alguns segundos; "Ver" abre o cartão. */
export default function SkillFlashHost() {
  const [card, setCard] = useState(null);
  useEffect(
    () =>
      onFlash((f) =>
        toast(`${f.card.by || "Alguém"} mostrou ${f.card.name} à mesa`, "info", 9000, { action: { label: "Ver", run: () => setCard(f.card) } })
      ),
    []
  );
  return (
    <Dialog open={!!card} onOpenChange={(v) => !v && setCard(null)}>
      <DialogContent className="tw gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogDescription className="sr-only">Habilidade mostrada à mesa</DialogDescription>
        {card && <SkillCardView card={card} />}
      </DialogContent>
    </Dialog>
  );
}
