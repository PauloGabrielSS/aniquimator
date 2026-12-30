import React, { useCallback, useEffect, useState } from "react";
import { Crown, Flag } from "lucide-react";
import { ReactBursts, RollFlashes } from "./TableFx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { readableOn } from "@/theme/build";
import { onFlash } from "@/local-db/flashes";
import { toast } from "@/components/shell/toast";
import { SkillIcon } from "@/libs/skillIcons";
import { SpellTile } from "@/libs/spellIcons";
import { SkillStars } from "../player/classes/SkillStars";
import { Markdown } from "../shell/MarkdownField";
import TargetBadges from "../player/TargetBadges";
import { showPortrait } from "./PortraitCard";

/** Cartão de uma habilidade mostrada à mesa: abre no meio da tela e some ao fechar. */
export function SkillCardView({ card }) {
  // `color`: selo da classe. `tint`: topo do cartão (vermelho nos feitiços ofensivos).
  const color = card.heroic ? "#d97706" : card.color || null;
  const tint = card.kind === "spell" && card.offensive ? "#dc2626" : color || "var(--primary)";
  return (
    <>
      <div className="flex items-center gap-4 px-6 pb-5 pt-6 pr-12" style={{ background: `color-mix(in oklab, ${tint} 18%, transparent)` }}>
        {card.kind === "spell" ? (
          <SpellTile cls={card.cls} spell={{ name: card.name, description: card.text, isOffensive: card.offensive, icon: card.icon || undefined }} className="size-16 rounded-2xl" glyph="size-10" />
        ) : (
        <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-background shadow-sm" style={{ color: tint }}>
          {card.kind === "summary" ? (
            <Flag className="size-9" />
          ) : (
            <SkillIcon skillName={card.icon || card.name} fallback={card.heroic ? Crown : undefined} className="size-9 opacity-100" />
          )}
        </span>
        )}
        <span className="min-w-0">
          {card.by && <span className="block text-xs font-medium text-muted-foreground">{card.kind === "summary" ? `Resumo de ${card.by}` : `${card.by} mostrou ${card.kind === "spell" ? "um feitiço" : "uma habilidade"} à mesa`}</span>}
          <DialogTitle className="text-xl font-semibold leading-tight">{card.name}</DialogTitle>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            {card.heroic ? (
              <span className="flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 text-[0.6875rem] font-semibold text-amber-950">
                <Crown className="size-3" /> Heroica
              </span>
            ) : (
              card.cls && (
                <span className="rounded-md bg-muted px-2 py-0.5 text-[0.6875rem] font-semibold" style={color ? { background: color, color: readableOn(color) } : undefined}>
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
          {card.limit && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[0.6875rem] font-semibold text-amber-800 dark:text-amber-300">{card.limit}</span>}
        </span>
        {card.facts?.length > 0 && (
          <dl className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {card.facts.map(([k, v]) => (
              <div key={k} className="rounded-lg border bg-muted/30 px-2.5 py-1.5">
                <dt className="text-[0.625rem] font-semibold uppercase tracking-wide text-muted-foreground">{k}</dt>
                <dd className="m-0 text-sm font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {card.text ? <Markdown terms className="text-foreground/90">{card.text}</Markdown> : <p className="text-sm text-muted-foreground">Sem descrição.</p>}
      </div>
    </>
  );
}

/** Recebe os cartões da mesa: um aviso por alguns segundos; "Ver" abre o cartão. */
export default function SkillFlashHost() {
  const [card, setCard] = useState(null);
  const [rolls, setRolls] = useState([]);
  const [bursts, setBursts] = useState([]);
  const doneRoll = useCallback((id) => setRolls((v) => v.filter((x) => x.id !== id)), []);
  const doneBurst = useCallback((id) => setBursts((v) => v.filter((x) => x.id !== id)), []);
  useEffect(
    () =>
      onFlash((f) => {
        if (f.card.kind === "roll") return setRolls((v) => [...v, f].slice(-4));
        if (f.card.kind === "react") {
          // Só aparece em cima do cartão, quando ele está na tela (combate aberto).
          const el = [...document.querySelectorAll("[data-react]")].find((e) => e.getAttribute("data-react") === f.card.to);
          const r = el?.getBoundingClientRect();
          if (r && r.bottom > 0 && r.top < innerHeight) setBursts((v) => [...v, { ...f, x: r.left + r.width - 56, y: r.top + 8 }].slice(-8));
          return;
        }
        return f.card.kind === "summary"
          ? toast(`${f.card.name}: veja o resumo`, "info", 12000, { action: { label: "Ver", run: () => setCard(f.card) } })
          : f.card.kind === "reveal"
          ? toast(`${f.card.by || "O mestre"} revelou ${f.card.name} no combate`, "info", 15000, { action: { label: "Ver", run: () => showPortrait({ ...f.card, by: "Revelado no combate" }) } })
          : toast(`${f.card.by || "Alguém"} mostrou ${f.card.name} à mesa`, "info", 9000, { action: { label: "Ver", run: () => setCard(f.card) } });
      }),
    []
  );
  return (
    <>
    {rolls.length > 0 && <RollFlashes list={rolls} onDone={doneRoll} />}
    {bursts.length > 0 && <ReactBursts list={bursts} onDone={doneBurst} />}
    <Dialog open={!!card} onOpenChange={(v) => !v && setCard(null)}>
      <DialogContent className="tw gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogDescription className="sr-only">Cartão mostrado à mesa</DialogDescription>
        {card && <SkillCardView card={card} />}
      </DialogContent>
    </Dialog>
    </>
  );
}
