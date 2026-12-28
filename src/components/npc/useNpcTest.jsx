import React, { useEffect, useId, useState } from "react";
import { npcDie, NPC_ATTRS } from "../../libs/combat";
import { MAX_DICE, RollBar, RollResultDialog, rollDice, cycleAttr } from "../player/playerSheet/AttributeRoller";
import { TypeIcon } from "../types";
import { useTranslate } from "../../translation/translate";
import { typeLabel } from "@/libs/damageTypes";

const OPENED = "aq-npc-test";


/**
 * Teste de atributo a partir da ficha do NPC: toque nos dados e role. Só quem
 * rolou vê o resultado; nada vai para o Discord. `container`: onde pôr a barra
 * (dentro de uma janela, o resto da página não recebe cliques).
 */
export default function useNpcTest(npc, container) {
  const id = useId();
  const [selection, setSelection] = useState([]); // ["DES", "AST"]
  const [mod, setMod] = useState(0);
  const [dice, setDice] = useState({}); // aumentos só para os testes desta ficha
  const [roll, setRoll] = useState(null);
  const clear = () => {
    setSelection([]);
    setMod(0);
  };
  // A galeria tem várias fichas, mas só há lugar para uma barra.
  useEffect(() => {
    const other = (e) => e.detail !== id && (clear(), setDice({}));
    window.addEventListener(OPENED, other);
    return () => window.removeEventListener(OPENED, other);
  }, [id]);

  const toggle = (short) => {
    window.dispatchEvent(new CustomEvent(OPENED, { detail: id }));
    setSelection((sel) => cycleAttr(sel, short));
  };
  const sizes = Object.fromEntries(NPC_ATTRS.map(([k, short]) => [short, npcDie({ ...npc, combatStats: { ...npc.combatStats, dice } }, k)]));
  const doRoll = (sel, m, action) => setRoll({ ...rollDice(sel.map((s) => ({ attr: s, size: sizes[s] })), m), selection: sel, mod: m, label: action?.label, action });
  const who = npc.name || "NPC";
  const { t } = useTranslate();
  /**
   * Rola um ataque ou uma magia da ficha: `{ label, a1, a2 (siglas), mod, vs: "DEF" | "DEF M",
   * damage: (ra) => ({ damage, type }) }`. O resultado mostra o dano com o RA.
   */
  const rollAction = (action) => {
    window.dispatchEvent(new CustomEvent(OPENED, { detail: id }));
    clear();
    doRoll([action.a1, action.a2], action.mod || 0, action);
  };
  const dealt = roll?.action?.damage ? roll.action.damage(roll.high) : null;
  const extra = roll?.action && (
    <div className="grid grid-cols-2 gap-2 text-center">
      <div className="rounded-xl border p-3">
        <div className="text-[0.6875rem] font-semibold text-muted-foreground">CONTRA</div>
        <div className="text-xl font-bold">{roll.action.vs}</div>
        <div className="text-[0.6875rem] text-muted-foreground">acerta se o resultado for igual ou maior</div>
      </div>
      <div className="rounded-xl border border-red-500/40 bg-red-500/5 p-3">
        <div className="text-[0.6875rem] font-semibold text-muted-foreground">DANO</div>
        {dealt?.damage != null ? (
          <>
            <div className="flex items-center justify-center gap-1 text-3xl font-bold tabular-nums text-red-700 dark:text-red-400">
              {dealt.damage} {dealt.type && <span className="scale-75"><TypeIcon type={dealt.type} /></span>}
            </div>
            <div className="text-[0.6875rem] text-muted-foreground">{dealt.type ? typeLabel(t, dealt.type) : "Dano"}{roll.critFail ? " · erra na falha crítica" : ""}</div>
          </>
        ) : (
          <div className="text-sm font-semibold text-muted-foreground">sem dano</div>
        )}
      </div>
    </div>
  );

  const ui = (
    <>
      <RollBar
        who={who}
        container={container}
        selection={selection}
        sizes={sizes}
        mod={mod}
        onModChange={setMod}
        onClear={() => {
          clear();
          setDice({});
        }}
        onDouble={() => setSelection((s) => [s[0], s[0]])}
        onRoll={() => {
          doRoll(selection, mod);
          clear();
        }}
      />
      <RollResultDialog who={who} roll={roll} onClose={() => setRoll(null)} onReroll={() => doRoll(roll.selection, roll.mod, roll.action)} extra={extra} />
    </>
  );
  return { selection, toggle, ui, dice, setDice, rollAction };
}
