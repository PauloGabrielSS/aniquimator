import { ipCost } from "../../../libs/passives";
import { useSpend } from "@/lib/spend";
import React from "react";
import { Sparkles } from "lucide-react";
import SpendToggle from "../../shell/SpendToggle";
import ClassHelp from "./ClassHelp";
import { SectionCard } from "../informations/EditPlayerBasics";
import ActiveSymbols, { symbolismLevel } from "../spells/ActiveSymbols";
import { useTranslate } from "../../../translation/translate";

/** Símbolos do Simbolista na ficha: ativos (com configuração) e aprendidos. */
export default function PlayerSymbol({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const [useIp, setUseIp] = useSpend(player?.id, "ip");
  const can = !!isEditMode && !!setPlayer;
  const ip = player.stats?.ip?.current ?? 0;
  const spendIp = (n) => setPlayer((p) => ({ ...p, stats: { ...p.stats, ip: { ...p.stats.ip, current: Math.max(0, p.stats.ip.current - n) } } }));
  const entries = [];
  (player.classes || []).forEach((c) =>
    (c.spells || []).forEach((s, idx) => {
      if (s && s.spellType === "symbol" && s.showInPlayerSheet !== false) entries.push({ spell: s, cls: c.name, idx });
    })
  );
  if (!entries.length) return null;
  const level = symbolismLevel(player);
  const totalActive = entries.reduce((n, e) => n + (e.spell.active?.length || 0), 0);

  const update = (clsName, idx, active) =>
    setPlayer((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.name === clsName ? { ...c, spells: c.spells.map((s, i) => (i === idx ? { ...s, active } : s)) } : c
      ),
    }));

  return (
    <div className="tw mt-3">
      <SectionCard
        icon={Sparkles}
        title="Símbolos"
        meter={{ value: totalActive, max: level ? level + 1 : 0 }}
        subtitle={`${totalActive} ativo${totalActive === 1 ? "" : "s"}`}
        action={
          <div className="flex shrink-0 items-center gap-1">
            {can && <SpendToggle kind="ip" checked={useIp} onChange={setUseIp} have={ip} />}
            <ClassHelp kind="symbolist" player={player} />
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          {entries.map(({ spell, cls, idx }) => (
            <div key={`${cls}-${idx}`} className="flex flex-col gap-3">
              {entries.length > 1 && (
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t(cls)}</span>
              )}
              <ActiveSymbols cost={ipCost(player, 2)}
                altar
                learned={spell.symbols || []}
                active={spell.active || []}
                level={level}
                selfId={player.id}
                groups={player.groups}
                fromName={player.name}
                editable={can}
                ip={ip}
                onSpendIp={can ? spendIp : undefined}
                spend={{ useIp }}
                onChange={(active) => update(cls, idx, active)}
              />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
