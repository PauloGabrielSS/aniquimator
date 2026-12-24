import React, { useEffect, useState } from "react";
import { Dices, Download, HeartPulse, NotebookPen, Pencil, ScrollText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { npcLabel, rollNpc, spellDamage } from "../../libs/combat";
import { calcDamage, calcMagic, calcPrecision } from "../../libs/npcs";
import NpcSheet from "../npc/NpcSheet";
import { Segmented } from "../player/equipment/GearEditor";
import { fmtMod } from "../player/playerSheet/AttributeRoller";
import AttributeBar from "./npcDetail/AttributeBar";
import EnemyTurn from "./npcDetail/EnemyTurn";
import NotesTab from "./npcDetail/NotesTab";
import RollsTab, { RollResult } from "./npcDetail/RollsTab";
import StatsTab from "./npcDetail/StatsTab";

const TABS = [["sheet", "Ficha", ScrollText], ["stats", "Estado", HeartPulse], ["rolls", "Rolagens", Dices], ["notes", "Notas", NotebookPen]];
const LABEL = { dexterity: "DEX", insight: "INS", might: "MIG", will: "WLP" };

/** Painel do NPC aberto no combate (tela cheia no celular). */
export default function NPCDetail({ npc, settings: s, isMobile, width, readOnly, onClose, onPatch, onStat, onStatus, onUltima, onPhase, onEdit, onTurn, addLog, openLogs, sheetRef, onDownload, onHitPlayers, onKnown, targets = [], partySize = 0, onSetting }) {
  const [tab, setTab] = useState("sheet");
  const [study, setStudy] = useState(0);
  const [last, setLast] = useState(null);
  const [picked, setPicked] = useState(null); // ação sugerida
  const [aimed, setAimed] = useState([]); // alvos sorteados
  const [pick, setPick] = useState([]); // atributos do próximo teste
  const [mod, setMod] = useState(0);
  const clearTest = () => {
    setPick([]);
    setMod(0);
  };
  // 1º toque escolhe, 2º no mesmo dobra o dado, 3º no mesmo tira (com dois já escolhidos, recomeça).
  const tapAttr = (k) => setPick((p) => (p.length >= 2 ? (p.every((x) => x === k) ? [] : [k]) : [...p, k]));
  useEffect(() => {
    clearTest();
    setStudy(0);
    setLast(null);
    setPicked(null);
    setAimed([]);
  }, [npc?.combatId]);
  if (!npc) return null;

  const name = npcLabel(npc);
  // Depois de qualquer rolagem: resultado no painel, críticos no registro, turno.
  const finish = (roll) => {
    setLast(roll);
    if (roll.fumble && s.logCritFailure) addLog("combat_sim_log_crit_failure", name);
    if (roll.crit && s.logCritSuccess) addLog("combat_sim_log_crit_success", name);
    after();
  };
  const after = () => {
    if (s.autoOpenLogs && !isMobile) openLogs();
    if (s.autoCheckTurnAfterRoll) onTurn(npc.combatId);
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
  const standard = (a1, a2) => {
    const roll = rollNpc(npc, a1, a2, mod);
    if (s.logStandardRoll) addLog("combat_sim_log_standard_roll", "--isStandardRoll--", { npcName: name, dice1: roll.d1, dice2: mod ? `${roll.d2} ${fmtMod(mod)}` : roll.d2, dice1Label: LABEL[a1], dice2Label: LABEL[a2], totalHitScore: roll.total });
    finish({ ...roll, name: "Teste de atributo" });
  };

  const dls = s.studyValues === "playtest" ? [7, 10, 13] : [10, 13, 16];
  const content = (
    <>
      <header className="flex shrink-0 items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="m-0 break-words text-lg font-bold leading-tight">{npc.name || "Sem nome"}</h2>
          {npc.combatStats?.combatNotes && <p className="m-0 text-xs font-semibold text-primary">{npc.combatStats.combatNotes}</p>}
        </div>
        {!readOnly && <Button size="sm" variant="ghost" onClick={onEdit}><Pencil /> Editar</Button>}
        <Button size="icon-sm" variant="ghost" aria-label="Fechar o NPC" onClick={onClose}><X /></Button>
      </header>
      <div role="tablist" aria-label="Partes do NPC" className="grid shrink-0 grid-cols-4 gap-1 rounded-xl bg-muted p-1">
        {TABS.map(([k, label, Icon]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("flex min-h-9 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[0.6875rem] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", tab === k ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>
      <RollResult roll={last} onClose={() => setLast(null)} onHitPlayers={onHitPlayers && ((r) => onHitPlayers({ from: `${npc.name}: ${r.name}`, total: r.total, crit: r.crit, fumble: r.fumble, damage: r.damage, type: r.type, vs: r.vs, ids: aimed }))} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === "sheet" && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                Estudo
                <Segmented value={study} onChange={setStudy} options={[[0, "Tudo"], ...dls.map((d, i) => [i + 1, `${d}+`])]} />
              </span>
              <Button size="icon-sm" variant="ghost" aria-label="Baixar a ficha como imagem" title="Baixar a ficha como imagem" onClick={onDownload}><Download /></Button>
            </div>
            {onKnown && (
              <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                A mesa sabe
                <Segmented value={npc.combatStats?.known || 0} onChange={onKnown} options={[[0, "Nada"], ...dls.map((d, i) => [i + 1, `${d}+`])]} />
              </span>
            )}
            {study > 0 && <p className="m-0 text-xs text-muted-foreground">Só o que os jogadores descobrem com {dls[study - 1]} ou mais no teste.</p>}
            <NpcSheet npc={npc} ref={sheetRef} study={study} pick={pick} onPick={tapAttr} />
          </div>
        )}
        {tab === "stats" && <StatsTab npc={npc} onStat={onStat} onStatus={onStatus} onUltima={onUltima} onPhase={onPhase} />}
        {tab === "rolls" && !readOnly && onSetting && <EnemyTurn npc={npc} settings={s} onSetting={onSetting} targets={targets} total={partySize} onPicked={setPicked} onTargets={setAimed} onLog={(text) => addLog(text)} />}
        {tab === "rolls" && <RollsTab key={npc.combatId} npc={npc} autoUseMP={s.autoUseMP} autoOneTarget={s.autoRollSpellOneTarget} onAttack={attack} onSpell={spell} picked={picked} onWeight={s.enemyRoutine && !readOnly ? (routine) => onPatch({ routine }) : null} />}
        {tab === "notes" && <NotesTab key={npc.combatId} npc={npc} onChange={onPatch} addLog={addLog} hideLogs={s.hideLogs} />}
      </div>
      <AttributeBar npc={npc} onDice={readOnly ? undefined : (dice) => onPatch({ dice })} pick={pick} onTap={tapAttr} onClear={clearTest} mod={mod} onMod={setMod} onRoll={() => { standard(pick[0], pick[1]); clearTest(); }} />
    </>
  );

  if (isMobile)
    return (
      <Dialog open onOpenChange={(v) => !v && onClose()}>
        <DialogContent bottomSheet={false} showCloseButton={false} className="tw flex h-[100dvh] max-h-none w-screen max-w-none flex-col gap-3 rounded-none border-0 p-3 sm:max-w-none">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <DialogDescription className="sr-only">Ficha, estado, rolagens e notas do NPC</DialogDescription>
          {content}
        </DialogContent>
      </Dialog>
    );
  return (
    <aside style={{ width }} aria-label={name} className="tw flex h-full min-w-[300px] shrink-0 flex-col gap-3 rounded-2xl border bg-card p-3 text-card-foreground">
      {content}
    </aside>
  );
}
