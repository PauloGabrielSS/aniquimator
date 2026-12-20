import React, { useEffect, useId, useState } from "react";
import { npcDie, NPC_ATTRS } from "../../libs/combat";
import { MAX_DICE, RollBar, RollResultDialog, rollDice } from "../player/playerSheet/AttributeRoller";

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
    setSelection((sel) => (sel.includes(short) ? sel.filter((s) => s !== short) : sel.length >= MAX_DICE ? sel : [...sel, short]));
  };
  const sizes = Object.fromEntries(NPC_ATTRS.map(([k, short]) => [short, npcDie({ ...npc, combatStats: { ...npc.combatStats, dice } }, k)]));
  const doRoll = (sel, m) => setRoll({ ...rollDice(sel.map((s) => ({ attr: s, size: sizes[s] })), m), selection: sel });
  const who = npc.name || "NPC";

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
      <RollResultDialog who={who} roll={roll} onClose={() => setRoll(null)} onReroll={() => doRoll(roll.selection, roll.mod)} />
    </>
  );
  return { selection, toggle, ui, dice, setDice };
}
