import React, { useRef, useState } from "react";
import { Dices, ListPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import useFoes from "@/hooks/useFoes";
import { attrShort } from "../../libs/playerEquipment";
import { damageType } from "../../libs/damageTypes";
import { weaponFx } from "../../libs/celFx";
import { TypeIcon } from "../player/stats/types";
import CastIsland, { useOnlyOne } from "../player/playerSheet/CastIsland";
import SendToBattle, { ActionStatus, TargetPicker } from "./SendToBattle";
import { ignoresResistance } from "./AffTag";
import useEvokeBond from "../player/playerSheet/EvokeBond";

const signed = (n) => (n > 0 ? ` + ${n}` : n < 0 ? ` − ${-n}` : "");

/** Pedido do ataque para o mestre, igual na ilha e na janela de detalhes. */
export const attackAction = (roll, t) => {
  const r = roll.result;
  return { ref: roll.ref, kind: "attack", title: t(roll.weapon.name) || "Ataque", total: r.precision, crit: r.critSuccess, fumble: r.critFail, damage: r.damage, type: r.type, vs: "def" };
};

/**
 * Preparo do ataque com arma: evoca um Laço, se quiser, e rola. Em combate aberto,
 * também marca os alvos e mostra o resultado, que vai sozinho ao mestre; fora dele,
 * o resultado abre na janela. "Detalhes" abre a janela da rolagem
 * (Ponto de Fabula, Laço, oportunidade).
 */
export default function AttackIsland({ player, weapon, mods, roll, details, onRoll, onDetails, onClose, t }) {
  const anchor = useRef(null);
  const [failed, setFailed] = useState(null); // ref do pedido que não chegou ao mestre
  useOnlyOne(true, onClose);
  const { fight, foes, setFoes, marked } = useFoes(player, { max: 30 });
  const type = weapon.noType ? "" : weapon.type;
  const prec = weapon.prec + (weapon.melee ? mods.precMelee : mods.precRanged);
  const damage = weapon.damage + (weapon.melee ? mods.dmgMelee : mods.dmgRanged);
  const r = roll?.result;
  const answer = roll && fight?.battle.actions?.find((a) => a.ref === roll.ref);
  const pierce = ignoresResistance(weapon.quality);
  const name = t(weapon.name) || "Arma";
  const evoke = useEvokeBond(player);
  return (
    <>
      <span ref={anchor} hidden />
      <CastIsland
        open={!details}
        anchor={anchor}
        player={player}
        color={damageType(type || "physical")?.color}
        fx={weaponFx(weapon)}
        title={`Ataque: ${name}`}
        preview={
          <span className="inline-flex items-center gap-1">
            {attrShort(weapon.att1)} + {attrShort(weapon.att2)}{signed(prec)}{evoke.bond && <span className="text-primary"> + {evoke.bond.value} Laço</span>} · RA{signed(damage)}
            {type && <span className="inline-flex [&_svg]:size-3.5"><TypeIcon type={type} /></span>}
          </span>
        }
        count={marked.length ? `${marked.length} alvo${marked.length > 1 ? "s" : ""}` : fight ? "Marque o alvo" : ""}
        pill={r ? `${r.precision} · ${r.damage} de dano` : marked.map((x) => x.name).join(", ")}
        restAfter={answer?.status === "pending" ? 30000 : 10000}
        onCancel={onClose}
        top={<>
          {fight && (
            <div className="max-h-28 overflow-y-auto px-4 pt-2">
              <TargetPicker npcs={fight.battle.npcs} value={foes} onChange={setFoes} dmgType={type} pierce={pierce} />
            </div>
          )}
          {evoke.row}
        </>}
        result={r ? (
          <>
            <p className="m-0 flex flex-wrap items-baseline gap-x-3 text-sm">
              <span><b className="text-xl font-black leading-none tabular-nums">{r.precision}</b> <span className="text-xs text-muted-foreground">na precisão</span></span>
              <span className="inline-flex items-center gap-1 font-bold tabular-nums text-red-700 dark:text-red-400">{r.damage} de dano{r.type && <span className="inline-flex [&_svg]:size-4"><TypeIcon type={r.type} /></span>}</span>
              {r.critSuccess && <b className="text-amber-700 dark:text-amber-300">Crítico!</b>}
              {r.critFail && <b className="text-red-600 dark:text-red-400">Falha crítica</b>}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {answer ? <ActionStatus action={answer} npcs={fight.battle.npcs} /> : roll.auto && roll.foes?.length && failed !== roll.ref ? "Enviando ao mestre…" : "Não enviado: mande pelos detalhes"}
              <Button size="sm" variant="outline" className="h-8 rounded-full" onClick={onDetails}><ListPlus /> Fabula, Laço e detalhes</Button>
            </div>
          </>
        ) : null}
      >
        <Button data-ripple className="rounded-full bg-red-600 text-white hover:bg-red-700" onClick={() => evoke.confirm(() => onRoll(weapon, fight ? marked.map((x) => x.id) : undefined, evoke.bond))}><Dices className="size-4" /> Atacar</Button>
      </CastIsland>
      {/* Só para mandar o pedido: a parte visível é a ilha, e corrigir é nos detalhes. */}
      {roll && fight && (
        <div hidden>
          <SendToBattle key={roll.ref} player={player} action={attackAction(roll, t)} start={roll.foes} auto={roll.auto} onAuto={(e) => e && setFailed(roll.ref)} />
        </div>
      )}
    </>
  );
}
