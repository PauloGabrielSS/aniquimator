import { useEffect, useState } from "react";
import { npcLabel, rollNpc, spellDamage } from "../../../libs/combat";
import { calcDamage, calcMagic, calcPrecision } from "../../../libs/npcs";

/**
 * Rolar ataques e feitiços de um NPC: registro, PM gastos, críticos e "marcar o turno".
 * Usado pela ficha do NPC e pelo painel "Turno atual". `last` é a última rolagem.
 */
export default function useNpcRolls({ npc, settings: s, addLog, onPatch, onTurn, openLogs, isMobile }) {
  const [last, setLast] = useState(null);
  useEffect(() => setLast(null), [npc?.combatId]);
  if (!npc) return { last: null, setLast, attack: () => {}, spell: () => {}, use: () => {}, roll: () => null };
  const name = npcLabel(npc);
  const after = () => {
    if (s.autoOpenLogs && !isMobile) openLogs?.();
    if (s.autoCheckTurnAfterRoll) onTurn?.(npc.combatId);
  };
  // Depois de qualquer rolagem: resultado na tela, críticos no registro, turno.
  const finish = (roll) => {
    setLast(roll);
    if (roll.fumble && s.logCritFailure) addLog("combat_sim_log_crit_failure", name);
    if (roll.crit && s.logCritSuccess) addLog("combat_sim_log_crit_success", name);
    after();
  };
  const attack = (a, info) => {
    const prec = calcPrecision(a, npc);
    const extra = calcDamage(a, npc);
    const roll = rollNpc(npc, info.at[0], info.at[1], prec);
    const damage = info.type === "nodmg" ? 0 : roll.high + extra;
    if (s.logAttack)
      addLog("combat_sim_log_attack", "--isAttack--", {
        npcName: name, attackName: info.name, range: info.far ? "distance" : "melee", damageType: info.type, dice1: roll.d1, dice2: roll.d2, prec: prec ? ` + ${prec}` : "",
        totalHitScore: roll.total, hr: roll.high, extraDamage: extra, damage, attackType: info.weapon ? "weapon" : "attack",
        effect: ((info.weapon ? s.showWeaponAttackEffect : s.showBaseAttackEffect) && a.special?.[0]) || "",
      });
    finish({ ...roll, vs: "def", name: info.name, type: info.type === "nodmg" ? null : info.type, damage: info.type === "nodmg" ? null : damage });
  };
  const spell = (a, targets) => {
    const cost = (Number(a.mp) || 0) * targets;
    if (s.autoUseMP && cost) onPatch({ currentMp: Math.max(0, (npc.combatStats?.currentMp ?? 0) - cost) });
    const effect = (s.showSpellEffect && a.effect) || "";
    if (a.type !== "offensive") {
      if (s.logSpellUse) addLog("combat_sim_log_spell_use", name, a.name, targets, { effect, markdown: true });
      return after();
    }
    const magic = calcMagic(npc);
    const roll = rollNpc(npc, a.attr1, a.attr2, magic);
    if (s.logSpellOffensiveRoll) addLog("combat_sim_log_spell_offensive_roll", "--isSpell--", { npcName: name, spellName: a.name, targets, dice1: roll.d1, dice2: roll.d2, extraMagic: magic ? ` + ${magic}` : "", totalHitScore: roll.total, hr: roll.high, effect });
    // Dano fixo do editor (【RA + N】); sem ele, o dano vem do texto do efeito.
    const fixed = a.damage != null && a.damage !== "" && a.damagetype !== "nodmg";
    const found = fixed ? { damage: roll.high + Number(a.damage), type: a.damagetype || "physical" } : spellDamage(a.effect, roll.high);
    const dealt = { ...found, type: found.type || (found.damage != null && a.damagetype !== "nodmg" ? a.damagetype : null) };
    return finish({ ...roll, vs: "mdef", name: a.name, type: dealt.type || null, damage: dealt.damage ?? null });
  };
  // Ação com relógio: não tem teste, só o registro e o turno.
  const use = (a) => {
    addLog(`${name} usou ${a.name || "uma ação"}`);
    after();
  };
  return { last, setLast, attack, spell, use, finish, name };
}
