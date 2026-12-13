import React from "react";
import { Sparkles } from "lucide-react";
import { SectionCard } from "../informations/EditPlayerBasics";
import { useTranslate } from "../../../translation/translate";
import { InvokerPanel, WELLSPRINGS } from "../spells/invokerParts";

/** Invocador na ficha de combate. */
export default function PlayerInvoker({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const entries = [];
  (player.classes || []).forEach((c) =>
    (c.spells || []).forEach((s, idx) => {
      if (s && s.spellType === "invocation" && s.showInPlayerSheet !== false) entries.push({ spell: s, cls: c.name, idx });
    })
  );
  if (!entries.length) return null;
  const can = isEditMode && !!setPlayer;
  const update = (cls, idx, patch) =>
    setPlayer((p) => ({ ...p, classes: p.classes.map((c) => (c.name === cls ? { ...c, spells: c.spells.map((s, i) => (i === idx ? { ...s, ...patch } : s)) } : c)) }));
  const spendMp = (n) => setPlayer((p) => ({ ...p, stats: { ...p.stats, mp: { ...p.stats.mp, current: Math.max(0, p.stats.mp.current - n) } } }));
  const ws = entries[0].spell.activeWellsprings || [];
  return (
    <div className="tw mt-3">
      <SectionCard icon={Sparkles} title="Invocações" subtitle={ws.length ? `Mananciais: ${ws.map((k) => WELLSPRINGS[k]?.label).join(" e ")}` : "Marque os mananciais da cena"}>
        <div className="flex flex-col gap-4">
          {entries.map(({ spell, cls, idx }) => (
            <div key={`${cls}-${idx}`}>
              {entries.length > 1 && <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">{t(cls)}</p>}
              <InvokerPanel invoker={spell} player={player} onUpdate={can ? (patch) => update(cls, idx, patch) : null} onSpendMp={can ? spendMp : null} editable={can} compact />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
