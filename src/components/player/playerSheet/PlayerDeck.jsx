import { useSpend } from "@/lib/spend";
import React from "react";
import SpendToggle from "../../shell/SpendToggle";
import { SectionCard } from "../informations/EditPlayerBasics";
import { useTranslate } from "../../../translation/translate";
import SpellDeck from "../spells/SpellDeck";

function CardsIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="3" y="5" width="11" height="16" rx="2" />
      <path d="M8 3h9a2 2 0 0 1 2 2v13" />
      <path d="M8.5 11.5 7 13l1.5 1.5L10 13z" />
    </svg>
  );
}

/** Baralho do Carteador na ficha de combate. */
export default function PlayerDeck({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const entries = [];
  (player.classes || []).forEach((c) =>
    (c.spells || []).forEach((s, idx) => {
      if (s && s.spellType === "deck" && s.showInPlayerSheet !== false) entries.push({ spell: s, cls: c.name, idx });
    })
  );
  const [useMp, setUseMp] = useSpend(player?.id, "mp");
  if (!entries.length) return null;

  const update = (cls, idx, deck) =>
    setPlayer &&
    setPlayer((p) => ({
      ...p,
      classes: p.classes.map((c) => (c.name === cls ? { ...c, spells: c.spells.map((s, i) => (i === idx ? { ...s, ...deck } : s)) } : c)),
    }));
  const spendMp = (n) =>
    setPlayer &&
    setPlayer((p) => ({
      ...p,
      stats: { ...p.stats, mp: { ...p.stats.mp, current: Math.min(p.stats.mp.max, Math.max(0, p.stats.mp.current - n)) } },
    }));

  return (
    <div className="tw mt-3">
      <SectionCard action={isEditMode && setPlayer && <SpendToggle checked={useMp} onChange={setUseMp} have={player.stats?.mp?.current ?? 0} />} icon={CardsIcon} title="Baralho do Carteador" subtitle="Toque ou arraste as cartas para combinar, usar ou descartar; dá para desfazer">
        <div className="flex flex-col gap-4">
          {entries.map(({ spell, cls, idx }) => (
            <div key={`${cls}-${idx}`} className="flex flex-col gap-2">
              {entries.length > 1 && <span className="text-xs font-semibold uppercase text-muted-foreground">{t(cls)}</span>}
              <SpellDeck
                deck={spell}
                player={player}
                setPlayer={isEditMode ? setPlayer : undefined}
                isEditMode={isEditMode && !!setPlayer}
                onDeckUpdate={(d) => update(cls, idx, d)}
                onSpendMp={spendMp}
                spend={{ useMp, setUseMp }}
              />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
