import { useSpend } from "@/lib/spend";
import React from "react";
import SpendToggle from "../../shell/SpendToggle";
import ClassHelp from "./ClassHelp";
import { Flower2 } from "lucide-react";
import { SectionCard } from "../informations/EditPlayerBasics";
import { useTranslate } from "../../../translation/translate";
import { germination } from "../../../libs/germination";
import { FloralistPanel, seedName } from "../spells/floralistParts";

/** Jardim do Floralista na ficha de combate. */
export default function PlayerMagiseed({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const entries = [];
  (player.classes || []).forEach((c) =>
    (c.spells || []).forEach((s, idx) => {
      if (s && s.spellType === "magiseed" && s.showInPlayerSheet !== false) entries.push({ spell: s, cls: c.name, idx });
    })
  );
  const [useMp, setUseMp] = useSpend(player?.id, "mp");
  if (!entries.length) return null;
  const can = isEditMode && !!setPlayer;
  const update = (cls, idx, patch) =>
    setPlayer((p) => ({ ...p, classes: p.classes.map((c) => (c.name === cls ? { ...c, spells: c.spells.map((s, i) => (i === idx ? { ...s, ...patch } : s)) } : c)) }));
  const spendMp = (n) => setPlayer((p) => ({ ...p, stats: { ...p.stats, mp: { ...p.stats.mp, current: Math.max(0, p.stats.mp.current - n) } } }));
  const cur = entries[0].spell.currentMagiseed;
  return (
    <div className="tw mt-3">
      <SectionCard action={<div className="flex shrink-0 items-center gap-1">{can && <SpendToggle checked={useMp} onChange={setUseMp} have={player.stats?.mp?.current ?? 0} />}<ClassHelp kind="floralist" player={player} /></div>} icon={Flower2} title="Jardim" subtitle={cur ? `${seedName(cur, t)} · germinação ${germination(entries[0].spell)}/4` : "Nenhuma magissemente plantada"}>
        <div className="flex flex-col gap-4">
          {entries.map(({ spell, cls, idx }) => (
            <div key={`${cls}-${idx}`}>
              {entries.length > 1 && <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">{t(cls)}</p>}
              <FloralistPanel spend={{ useMp, setUseMp }} data={spell} player={player} onUpdate={can ? (patch) => update(cls, idx, patch) : null} onSpendMp={can ? spendMp : null} editable={can} />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
