import { useSpend } from "@/lib/spend";
import React from "react";
import { Brain } from "lucide-react";
import { SectionCard } from "../informations/EditPlayerBasics";
import SpendToggle from "../../shell/SpendToggle";
import { useTranslate } from "../../../translation/translate";
import { EsperPanel } from "../spells/esperParts";

/** Esper na ficha de combate. */
export default function PlayerGift({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const [useMp, setUseMp] = useSpend(player?.id, "mp");
  const entries = [];
  (player.classes || []).forEach((c) =>
    (c.spells || []).forEach((s, idx) => {
      if (s && s.spellType === "gift" && s.showInPlayerSheet !== false) entries.push({ spell: s, cls: c.name, idx });
    })
  );
  if (!entries.length) return null;
  const can = isEditMode && !!setPlayer;
  const update = (cls, idx, patch) =>
    setPlayer((p) => ({ ...p, classes: p.classes.map((c) => (c.name === cls ? { ...c, spells: c.spells.map((s, i) => (i === idx ? { ...s, ...patch } : s)) } : c)) }));
  const spendMp = (n) => setPlayer((p) => ({ ...p, stats: { ...p.stats, mp: { ...p.stats.mp, current: Math.max(0, p.stats.mp.current - n) } } }));
  const C = Math.min(4, Number(entries[0].spell.clock) || 0);
  return (
    <div className="tw mt-3">
      <SectionCard
        icon={Brain}
        title="Dons Psíquicos"
        subtitle={`Relógio Mental ${C}/4 · próximo dom ${Math.max(5, 5 * C)} PM`}
        action={can && <SpendToggle checked={useMp} onChange={setUseMp} have={player.stats?.mp?.current ?? 0} />}
      >
        <div className="flex flex-col gap-4">
          {entries.map(({ spell, cls, idx }) => (
            <div key={`${cls}-${idx}`}>
              {entries.length > 1 && <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">{t(cls)}</p>}
              <EsperPanel data={spell} player={player} onUpdate={can ? (patch) => update(cls, idx, patch) : null} onSpendMp={can ? spendMp : null} editable={can} spend={{ useMp }} />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
