import React, { useRef, useState } from "react";
import { Dices, ListPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import useFoes from "@/hooks/useFoes";
import { attrShort } from "../../libs/playerEquipment";
import { damageType } from "../../libs/damageTypes";
import { weaponFx } from "../../libs/celFx";
import { TypeIcon } from "../player/stats/types";
import CastIsland, { IslandCost, useOnlyOne } from "../player/playerSheet/CastIsland";
import SendToBattle, { ActionStatus, TargetPicker } from "./SendToBattle";
import { ignoresResistance } from "./AffTag";
import useEvokeBond from "../player/playerSheet/EvokeBond";
import { IslandChips } from "../player/playerSheet/PrepIsland";
import { attackChoices, tameLimit, withChoices } from "../../libs/attackOptions";

const signed = (n) => (n > 0 ? ` + ${n}` : n < 0 ? ` − ${-n}` : "");

/** Pedido do ataque para o mestre, igual na ilha e na janela de detalhes. */
export const attackAction = (roll, t) => {
  const r = roll.result;
  return { ref: roll.ref, kind: "attack", title: t(roll.weapon.name) || "Ataque", total: r.precision, crit: r.critSuccess, fumble: r.critFail, damage: r.damage, type: r.type, vs: "def", ...(roll.plan?.conds?.length && { conds: roll.plan.conds }), ...(roll.plan?.mploss && { mploss: roll.plan.mploss }) };
};

/**
 * Preparo do ataque com arma: evoca um Laço, se quiser, e rola. Em combate aberto,
 * também marca os alvos e mostra o resultado, que vai sozinho ao mestre; fora dele,
 * o resultado abre na janela. "Detalhes" abre a janela da rolagem
 * (Ponto de Fabula, Laço, oportunidade).
 */
export default function AttackIsland({ player, weapon: base, mods, roll, details, onRoll, onDetails, onClose, t }) {
  const anchor = useRef(null);
  // Opções dos poderes: trocar um dado por outro maior já vem ligado, porque só melhora o teste.
  const choices = attackChoices(player, base);
  const [on, setOn] = useState(() => choices.filter((x) => x.on).map((x) => x.v));
  const plan = withChoices(player, base, on.filter((v) => choices.some((x) => x.v === v)));
  const weapon = plan.weapon;
  const mp = player.stats?.mp?.current ?? 0;
  const toggle = (v) =>
    setOn((cur) => {
      if (cur.includes(v)) return cur.filter((x) => x !== v);
      if (!v.startsWith("tame:")) return [...cur, v];
      const tame = [...cur.filter((x) => x.startsWith("tame:")), v].slice(-tameLimit(player, base));
      return [...cur.filter((x) => !x.startsWith("tame:")), ...tame];
    });
  const loose = choices.filter((x) => !x.group);
  const tame = choices.filter((x) => x.group);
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
            {attrShort(weapon.att1)} + {attrShort(weapon.att2)}{signed(prec)}{evoke.bond && <span className="text-primary"> + {evoke.bond.value} Laço</span>} · {plan.mute ? "sem dano" : <>RA{signed(damage + plan.shadow)}{plan.shadow > 0 && " + dado de VIG"}</>}
            {type && !plan.mute && <span className="inline-flex [&_svg]:size-3.5"><TypeIcon type={type} /></span>}
          </span>
        }
        count={marked.length ? `${marked.length} alvo${marked.length > 1 ? "s" : ""}` : fight ? "Marque o alvo" : ""}
        pill={r ? `${r.precision} · ${roll.plan?.mute ? "sem dano" : `${r.damage} de dano`}` : marked.map((x) => x.name).join(", ")}
        restAfter={answer?.status === "pending" ? 30000 : 10000}
        onCancel={onClose}
        cost={plan.mp > 0 && <IslandCost unit="PM" cost={plan.mp} have={mp} />}
        top={(fight || choices.length > 0) && (
          <div className="flex max-h-[38vh] flex-col gap-2 overflow-y-auto px-4 pt-2">
            {loose.length > 0 && <IslandChips label="Poderes neste ataque" value={on} onChange={toggle} items={loose} />}
            {tame.length > 0 && (
              <div className="flex min-w-0 items-center gap-2 text-xs">
                <span className="shrink-0 font-medium text-muted-foreground" title="O ataque que acertar não causa dano e faz isto">{tame[0].group}:</span>
                <IslandChips label={`${tame[0].group} (no lugar do dano)`} value={on} onChange={toggle} items={tame} />
              </div>
            )}
            {fight && <TargetPicker npcs={fight.battle.npcs} value={foes} onChange={setFoes} dmgType={type} pierce={pierce} />}
          </div>
        )}
        result={r ? (
          <>
            <p className="m-0 flex flex-wrap items-baseline gap-x-3 text-sm">
              <span><b className="text-xl font-black leading-none tabular-nums">{r.precision}</b> <span className="text-xs text-muted-foreground">na precisão</span></span>
              <span className="inline-flex items-center gap-1 font-bold tabular-nums text-red-700 dark:text-red-400">{roll.plan?.mute ? roll.plan.notes.join(" · ") : `${r.damage} de dano`}{r.type && !roll.plan?.mute && <span className="inline-flex [&_svg]:size-4"><TypeIcon type={r.type} /></span>}</span>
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
        {evoke.button}
        <Button data-ripple disabled={plan.mp > mp} className="rounded-full bg-red-600 text-white hover:bg-red-700" onClick={() => evoke.confirm(() => onRoll(weapon, fight ? marked.map((x) => x.id) : undefined, evoke.bond, plan))}><Dices className="size-4" /> Atacar</Button>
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
