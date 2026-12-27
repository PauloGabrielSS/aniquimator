import React, { useMemo, useState } from "react";
import { Crosshair, Dices, Sparkles, Sword, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { getEquipment } from "../../../libs/playerEquipment";
import { spellMp } from "@/libs/spellCost";
import { weaponIcon } from "@/libs/weaponIcons";
import { useAttackRoll } from "./EquipmentPanel";
import { CastPanel } from "./PlayerSpells";

/**
 * PROTÓTIPO: ações rápidas da aba Principal. Armas equipadas (rolar ataque) e os primeiros
 * feitiços ofensivos (lançar ali mesmo), para um turno comum não precisar trocar de aba.
 */
export default function QuickActions({ player, setPlayer, isEditMode, onMore }) {
  const { t } = useTranslate();
  const eq = useMemo(() => getEquipment(player), [player]);
  const { doRoll, dialog } = useAttackRoll(player, setPlayer, isEditMode, eq);
  const [casting, setCasting] = useState(null);
  const spells = useMemo(
    () =>
      (player.classes || [])
        .flatMap((c) => (c.spells || []).map((s, i) => ({ ...s, _key: `${c.name}-${i}` })))
        .filter((s) => s && s.spellType === "default" && s.showInPlayerSheet !== false)
        .sort((a, b) => (b.isOffensive ? 1 : 0) - (a.isOffensive ? 1 : 0))
        .slice(0, 4),
    [player.classes]
  );
  return (
    <section className="tw overflow-hidden rounded-2xl border border-primary/30 bg-card">
      <header className="flex items-center gap-2 border-b border-primary/20 bg-primary/10 px-4 py-2.5">
        <Zap className="size-4 text-primary" />
        <h2 className="text-sm font-semibold">Ações rápidas</h2>
      </header>
      <div className="flex flex-col gap-3 p-3">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold text-muted-foreground">Armas equipadas</p>
          {eq.weapons.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma arma equipada.</p>}
          {eq.weapons.map((w, i) => {
            const Icon = weaponIcon(w.icon) || (w.melee ? Sword : Crosshair);
            return (
              <div key={`${w.name}-${i}`} className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5">
                <Icon className="size-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{t(w.name)}</span>
                {isEditMode && <Button size="sm" onClick={() => doRoll(w)} aria-label={`Rolar ataque com ${t(w.name)}`}><Dices /> Rolar</Button>}
              </div>
            );
          })}
        </div>
        {spells.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-semibold text-muted-foreground">Feitiços</p>
            {spells.map((s) => (
              <div key={s._key} className="rounded-lg border">
                <div className="flex items-center gap-2 px-2.5 py-1.5">
                  <Sparkles className={cn("size-4 shrink-0", s.isOffensive ? "text-rose-600" : "text-sky-600")} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{t(s.name || s.spellName)}</span>
                  <span className="text-xs tabular-nums text-muted-foreground">{spellMp(s, player).mp} PM</span>
                  {isEditMode && <Button size="sm" variant={casting === s._key ? "secondary" : "outline"} onClick={() => setCasting(casting === s._key ? null : s._key)}>Lançar</Button>}
                </div>
                {casting === s._key && <div className="border-t p-2"><CastPanel spell={s} player={player} setPlayer={setPlayer} onClose={() => setCasting(null)} useMp useIp={false} /></div>}
              </div>
            ))}
          </div>
        )}
        {onMore && <Button variant="ghost" size="sm" className="self-start" onClick={onMore}>Ver todas as habilidades e feitiços</Button>}
      </div>
      {dialog}
    </section>
  );
}
