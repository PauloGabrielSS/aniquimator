import { useSpend } from "@/lib/spend";
import React from "react";
import { Dna } from "lucide-react";
import { SectionCard } from "../informations/EditPlayerBasics";
import SpendToggle from "../../shell/SpendToggle";
import { useTranslate } from "../../../translation/translate";
import { MutantPanel, formName, therioCost } from "../spells/mutantParts";

/** Mutante na ficha de combate. */
export default function PlayerTherioforms({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const [useHp, setUseHp] = useSpend(player?.id, "hp");
  const entries = [];
  (player.classes || []).forEach((c) =>
    (c.spells || []).forEach((s, idx) => {
      if (s && s.spellType === "therioform" && s.showInPlayerSheet !== false) entries.push({ spell: s, cls: c.name, idx });
    })
  );
  if (!entries.length) return null;
  const can = isEditMode && !!setPlayer;
  const update = (cls, idx, patch) =>
    setPlayer((p) => ({ ...p, classes: p.classes.map((c) => (c.name === cls ? { ...c, spells: c.spells.map((s, i) => (i === idx ? { ...s, ...patch } : s)) } : c)) }));
  const active = entries[0].spell.activeForms || [];
  const hp = player.stats?.hp?.current ?? 0;
  return (
    <div className="tw mt-3">
      <SectionCard
        icon={Dna}
        title="Terioformas"
        subtitle={active.length ? `Ativas: ${active.map((f) => formName(f, t)).join(" + ")}` : `Teriomorfose: ação + ${therioCost(player)} PV`}
        action={can && <SpendToggle kind="hp" checked={useHp} onChange={setUseHp} amount={therioCost(player)} have={hp} />}
      >
        <div className="flex flex-col gap-4">
          {entries.map(({ spell, cls, idx }) => (
            <div key={`${cls}-${idx}`}>
              {entries.length > 1 && <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">{t(cls)}</p>}
              <MutantPanel data={spell} player={player} onUpdate={can ? (patch) => update(cls, idx, patch) : null} setPlayer={can ? setPlayer : null} editable={can} spend={{ useHp }} />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
