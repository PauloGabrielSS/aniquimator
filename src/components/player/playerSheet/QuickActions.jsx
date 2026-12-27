import React, { useMemo, useState } from "react";
import { ChevronDown, Crosshair, Dices, Sparkles, Sword, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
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
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem("aniq.quickActions") !== "closed";
    } catch {
      return true;
    }
  });
  const toggle = () => {
    setOpen((v) => {
      try {
        localStorage.setItem("aniq.quickActions", v ? "closed" : "open");
      } catch {
        /* só nesta página */
      }
      return !v;
    });
  };
  // Todas as linhas na mesma grade: ícone, nome, custo e botão com a mesma largura.
  const row = "grid grid-cols-[1rem_minmax(0,1fr)_auto_5.75rem] items-center gap-2 rounded-lg border px-2.5 py-1.5";
  const action = "w-full justify-center";
  return (
    <section className="tw overflow-hidden rounded-2xl border border-primary/30 bg-card">
      <button type="button" onClick={toggle} aria-expanded={open} className={cn("flex w-full items-center gap-2 bg-primary/10 px-4 py-2.5 text-left hover:bg-primary/15", open && "border-b border-primary/20")}>
        <Zap className="size-4 text-primary" />
        <h2 className="m-0 flex-1 text-sm font-semibold">Ações rápidas</h2>
        {!open && <span className="text-xs text-muted-foreground tabular-nums">{eq.weapons.length + spells.length}</span>}
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} className="overflow-hidden">
      <div className="flex flex-col gap-3 p-3">
        <div className="flex flex-col gap-1.5">
          <p className="m-0 text-xs font-semibold text-muted-foreground">Armas equipadas</p>
          {eq.weapons.length === 0 && <p className="m-0 text-sm text-muted-foreground">Nenhuma arma equipada.</p>}
          {eq.weapons.map((w, i) => {
            const Icon = weaponIcon(w.icon) || (w.melee ? Sword : Crosshair);
            return (
              <div key={`${w.name}-${i}`} className={row}>
                <Icon className="size-4 text-primary" />
                <span className="truncate text-sm font-medium" title={t(w.name)}>{t(w.name)}</span>
                <span />
                {isEditMode ? <Button size="sm" className={action} onClick={() => doRoll(w)} aria-label={`Rolar ataque com ${t(w.name)}`}><Dices /> Rolar</Button> : <span />}
              </div>
            );
          })}
        </div>
        {spells.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="m-0 text-xs font-semibold text-muted-foreground">Feitiços</p>
            {spells.map((s) => (
              <div key={s._key} className="overflow-hidden rounded-lg border">
                <div className={cn(row, "rounded-none border-0")}>
                  <Sparkles className={cn("size-4", s.isOffensive ? "text-rose-600" : "text-sky-600")} />
                  <span className="truncate text-sm font-medium" title={t(s.name || s.spellName)}>{t(s.name || s.spellName)}</span>
                  <span className="text-right text-xs tabular-nums text-muted-foreground">{spellMp(s, player).mp} PM</span>
                  {isEditMode ? <Button size="sm" className={action} variant={casting === s._key ? "secondary" : "outline"} onClick={() => setCasting(casting === s._key ? null : s._key)}>Lançar</Button> : <span />}
                </div>
                {casting === s._key && <div className="border-t p-2"><CastPanel spell={s} player={player} setPlayer={setPlayer} onClose={() => setCasting(null)} useMp useIp={false} /></div>}
              </div>
            ))}
          </div>
        )}
        {onMore && <Button variant="ghost" size="sm" className="self-start" onClick={onMore}>Ver todos os feitiços</Button>}
      </div>
          </motion.div>
        )}
      </AnimatePresence>
      {dialog}
    </section>
  );
}
