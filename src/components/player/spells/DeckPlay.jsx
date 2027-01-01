import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import SetChip from "./SetChip";
import { RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { toast } from "@/components/shell/toast";
import useFoes, { standingFoes, tellMaster } from "@/hooks/useFoes";
import { damageType } from "../../../libs/damageTypes";
import { TypeIcon } from "../stats/types";
import { TargetPicker } from "../../battle/SendToBattle";
import CastIsland, { IslandCost, useBriefly, useOnlyOne } from "../playerSheet/CastIsland";
import AllyPicker, { SELF_ID, applyToTargets, useGroupAllies } from "../playerSheet/AllyPicker";
import { Md } from "./TinkererParts";

const CONDITIONS = ["Abalado", "Atordoado", "Fraco", "Lento"];
const chip = "flex min-h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&_svg]:size-3.5";
const plain = (x) => String(x || "").replace(/\*\*/g, "");

/**
 * Jogada do Carteador em preparo. As cartas escolhidas ficam em leque na ilha
 * (tocar devolve à mão), o conjunto formado muda na hora e, ao jogar, a ilha
 * mostra o efeito e as cartas compradas.
 * `picks` = [{ i, card }]; `effectOf(conjunto)` = { text, damage?, types?, aim, max?, conditions? };
 * `onPlay(conjunto|null, texto)` joga e devolve as cartas compradas.
 */
export default function DeckPlay({ player, setPlayer, picks, sets, maxCards, near, effectOf, renderCard, setId, onSetId, onToggle, onClear, onPlay, pay, children }) {
  const panel = useRef(null);
  const [type, setType] = useState(null);
  const [conds, setConds] = useState([]);
  const [ids, setIds] = useState([]);
  const [played, setPlayed] = useState(null); // { name, text, drawn, status }
  const [showing, setShowing] = useBriefly();
  const open = picks.length > 0;
  useOnlyOne(open || showing, () => (onClear(), setShowing(false)));

  useEffect(() => { if (open) setShowing(false); }, [open, setShowing]); // nova jogada tira o resultado anterior

  const n = picks.length;
  const set = sets.find((s) => s.id === setId) || sets[0] || null;
  const eff = set ? effectOf(set) : null;
  const types = [...new Set(eff?.types || [])];
  const dmgType = types.includes(type) ? type : types[0];
  const allies = useGroupAllies(player?.id);
  const foeAim = eff?.aim === "foes";
  const max = eff?.max || 30;
  const { fight, foes, setFoes, marked } = useFoes(player, { on: open && foeAim, max });
  const battleOn = !!fight;
  // Conjunto que pega todos já marca todos; trocar de conjunto recomeça os alvos.
  useEffect(() => {
    setConds([]);
    setIds(eff?.aim === "allies" ? [...(setPlayer ? [SELF_ID] : []), ...allies.filter((a) => !a.npc).map((a) => a.id)] : []);
    if (foeAim && battleOn) setFoes((v) => (eff.max ? v.slice(0, eff.max) : standingFoes(fight.battle.npcs)));
  }, [set?.id, eff?.aim, battleOn]); // eslint-disable-line react-hooks/exhaustive-deps

  const targets = !eff ? [] : foeAim ? marked : eff.aim === "allies" ? ids.map((id) => (id === SELF_ID ? { id, name: "Em mim", img: player?.info?.imgurl } : allies.find((a) => a.id === id))).filter(Boolean) : [];
  const price = n * 5;
  const lack = pay.on && pay.have != null && pay.have < price;
  const typeName = dmgType && damageType(dmgType)?.label.toLowerCase();
  const brief = !eff ? "" : eff.damage != null ? `${eff.damage} de dano de ${typeName}` : eff.conditions ? `${foeAim ? "sofre" : "cura"} ${conds.length ? conds.join(" e ").toLowerCase() : "2 condições"}` : eff.brief + (typeName ? ` de ${typeName}` : "");

  const play = async () => {
    const at = { set, targets, foeAim, fight, foes: marked.map((x) => x.id), ids };
    const text = eff ? `${plain(eff.text)}${eff.conditions && conds.length ? ` Escolhidas: ${conds.join(" e ")}.` : ""}${types.length > 1 ? ` Tipo: ${typeName}.` : ""}` : "";
    const drawn = onPlay(set, text);
    const base = { name: set?.name || "Cartas trocadas", text: brief, drawn };
    setPlayed(base);
    setShowing(true);
    if (!set || !targets.length) return;
    const names = targets.map((x) => x.name).join(", ");
    try {
      if (at.foeAim) await tellMaster(at.fight, player, `${set.name}: ${brief}`, at.foes);
      else await applyToTargets({ allies, ids: at.ids, setPlayer, from: player, kind: "other", effect: { title: set.name, text: text.slice(0, 780), duration: "Instantânea", fromName: player?.name || "Carteador" } });
      setPlayed({ ...base, status: at.foeAim ? `Enviado ao mestre: ${names}` : `Em ${names}` });
    } catch (e) {
      toast.error(e.message);
      setPlayed({ ...base, status: "O mestre não foi avisado" });
    }
  };

  const hint = n < 2 ? `Escolha de 2 a ${maxCards} cartas` : n > maxCards ? `Seu NP permite até ${maxCards}` : near && !set ? `Falta 1 para ${near}` : "";
  return (
    <div ref={panel}>
      <CastIsland
        open={open || showing}
        player={player}
        dmgType={foeAim ? dmgType : undefined}
        pill={open ? `${n} carta${n > 1 ? "s" : ""}` : ""}
        anchor={panel}
        color={set ? damageType(dmgType)?.color || "#10b981" : "#94a3b8"}
        title={open ? set?.name || (n < 2 ? "Montando a jogada" : "Sem conjunto") : played?.name}
        preview={brief || undefined}
        targets={targets}
        onRemove={(id) => (foeAim ? setFoes : setIds)((v) => v.filter((x) => x !== id))}
        count={hint || (foeAim && !targets.length ? (fight ? "Marque o alvo" : eff.max ? "1 ou 2 inimigos" : "Todos os inimigos") : !set ? "Descarta e compra a mesma quantidade" : near ? `Mais 1: ${near}` : "")}
        cost={<IslandCost unit="PM" cost={price} have={pay.have ?? price} on={pay.on} />}
        onCancel={() => (open ? onClear() : setShowing(false))}
        result={!open && played ? (
          <>
            {played.text && <p className="m-0 text-sm font-semibold">{played.text}</p>}
            {played.status && <p className="m-0 text-xs text-muted-foreground">{played.status}</p>}
            {played.drawn.length > 0 && (
              <div className="mt-1.5 flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Comprou</span>
                {played.drawn.map((c, i) => (
                  <motion.span key={i} initial={{ opacity: 0, rotateY: 90, y: 10 }} animate={{ opacity: 1, rotateY: 0, y: 0 }} transition={{ ...SPRING, delay: 0.15 + i * 0.09 }}>
                    {renderCard(c)}
                  </motion.span>
                ))}
              </div>
            )}
          </>
        ) : null}
        top={open && (
          <div data-drop="mesa" className="flex items-center gap-3 overflow-x-auto px-4 pb-1 pt-3 [scrollbar-width:none]">
            <div className="flex shrink-0 pl-1">
              <AnimatePresence initial={false} mode="popLayout">
                {picks.map(({ i, card }, k) => {
                  const shown = set?.cards[k] || card; // o curinga aparece com o valor que assumiu
                  return (
                    <motion.div key={i} layout initial={{ opacity: 0, y: 26, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1, rotate: (k - (n - 1) / 2) * 4 }} exit={{ opacity: 0, y: 26, scale: 0.8 }} transition={SPRING} className={cn(k > 0 && "-ml-2")}>
                      {renderCard(shown, () => onToggle(i))}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
            {sets.length > 1 && sets.map((s) => (
              <button key={s.id} type="button" aria-pressed={s.id === set.id} onClick={() => onSetId(s.id)} className={cn(chip, s.id === set.id ? "border-emerald-500 bg-emerald-500/15 font-semibold" : "text-muted-foreground hover:bg-muted")}>
                <SetChip id={s.id} className="size-6" /> {s.name}
              </button>
            ))}
          </div>
        )}
      >
        <Button className={cn("rounded-full", set && "bg-emerald-700 text-white hover:bg-emerald-800")} disabled={n < 2 || n > maxCards || lack} onClick={play}>
          {set ? <Sparkles className="size-4" /> : <RefreshCw className="size-4" />} {set ? "Jogar" : "Trocar"}
        </Button>
      </CastIsland>

      {open && (
        <div className="flex flex-col gap-2.5 rounded-xl border border-primary/40 bg-primary/5 p-3">
          <div className="flex flex-wrap items-center gap-2">
            {set && <SetChip id={set.id} />}
            <span className="text-sm font-bold">{set ? set.name : `${n} carta${n > 1 ? "s" : ""}`}</span>
            {set && <span className="text-xs text-muted-foreground">{set.req}</span>}
            {children}
          </div>
          {eff && <Md className="text-sm">{eff.text}</Md>}
          {types.length > 1 && (
            <div role="group" aria-label="Tipo de dano" className="flex flex-wrap gap-1.5">
              {types.map((k) => (
                <button key={k} type="button" aria-pressed={k === dmgType} onClick={() => setType(k)} className={cn(chip, k === dmgType ? "border-primary bg-primary/12 font-semibold" : "hover:bg-muted")}>
                  <TypeIcon type={k} /> {damageType(k)?.label}
                </button>
              ))}
            </div>
          )}
          {eff?.conditions && (
            <div role="group" aria-label="Condições" className="flex flex-wrap gap-1.5">
              {CONDITIONS.map((c) => (
                <button key={c} type="button" aria-pressed={conds.includes(c)} onClick={() => setConds((v) => (v.includes(c) ? v.filter((x) => x !== c) : [...v, c].slice(-2)))} className={cn(chip, conds.includes(c) ? "border-primary bg-primary/12 font-semibold" : "hover:bg-muted")}>{c}</button>
              ))}
            </div>
          )}
          {foeAim && fight && <TargetPicker npcs={fight.battle.npcs} value={foes} onChange={setFoes} max={max} dmgType={dmgType} />}
          {eff?.aim === "allies" && <AllyPicker allies={allies} selected={ids} onChange={setIds} label="Quem recebe" self={setPlayer ? { img: player?.info?.imgurl } : undefined} />}
        </div>
      )}
    </div>
  );
}
