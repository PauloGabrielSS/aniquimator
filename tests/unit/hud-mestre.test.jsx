// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import BattleHud, { autoPins } from "../../src/components/battle/BattleHud";
import { roundState } from "../../src/components/battle/RoundPanel";
import CombatPanelSettings from "../../src/components/combatSim/CombatPanelSettings";
import { keepPins, masterBattle, withAuto } from "../../src/libs/masterHud";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
delete Element.prototype.animate;
const npc = (combatId, name, stats) => ({ id: `f-${combatId}`, combatId, name, lvl: 5, species: "Beast", attributes: { dexterity: 8, insight: 8, might: 8, will: 8 }, combatStats: { currentHp: 12, currentMp: 5, ...stats } });
const enc = { round: 2, party: [{ id: "a", groupId: "g" }, { id: "b", groupId: "outra" }], turn: { npc: "n2" } };
const npcs = [npc("n1", "Serpe", { anon: "???" }), npc("n2", "Espião", { hidden: true })];
const put = async (node) => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<MemoryRouter>{node}</MemoryRouter>));
  return { box, close: () => act(async () => (root.unmount(), box.remove())) };
};

it("o mestre vê os ocultos, o nome verdadeiro, os PV e personagens de qualquer mesa", () => {
  const b = masterBattle(enc, npcs, { a: { v: { hp: [1, 2] } } }, "npc");
  expect(b.npcs.map((n) => [n.name, n.hidden, n.hp[0]])).toEqual([["Serpe", false, 12], ["Espião", true, 12]]);
  expect(b.party.map((m) => m.id)).toEqual(["a", "b"]);
  expect(b.turn).toEqual({ npc: "n2" });
  expect(npcs[1].combatStats.hidden).toBe(true); // o original não muda
});

it("a posição automática só é guardada em quem foi arrastado", () => {
  const auto = [{ k: "n1", x: 44, y: 36 }, { k: "n2", x: 56, y: 36 }];
  const saved = [{ k: "n1", x: 5, y: 5 }];
  expect(withAuto(saved, auto)).toEqual([saved[0], auto[1]]);
  expect(keepPins([saved[0], auto[1]], saved, auto)).toEqual(saved);
  expect(keepPins([saved[0], { k: "n2", x: 10, y: 10 }], saved, auto)).toHaveLength(2);
});

it("na HUD do mestre, tocar abre a ficha e há dano e ações", async () => {
  const chars = new Map([["a", { id: "a", name: "Lia", info: {} }], ["b", { id: "b", name: "Bram", info: {} }]]);
  const b = masterBattle(enc, npcs, {}, "npc");
  const { allies, enemies } = roundState(b, chars);
  const master = { board: undefined, tokens: [{ key: "n1", name: "Serpe", side: "npc" }, { key: "n2", name: "Espião", side: "npc", hidden: true }], onPins: vi.fn(), onStat: vi.fn(), onActions: vi.fn(), selected: null };
  const onOpen = vi.fn();
  const { box, close } = await put(<BattleHud battle={b} chars={chars} data={new Map(b.npcs.map((n) => [n.key, n]))} allies={allies} enemies={enemies} mine={[]} view={{}} onOpen={onOpen} onFull={() => {}} sideText="" master={master} />);
  await act(async () => box.querySelector('[aria-label="Abrir a ficha de Serpe"]').click());
  expect(onOpen).toHaveBeenCalledWith({ npc: "n1" });
  await act(async () => box.querySelector('[aria-label="Dano ou cura em Espião"]').click());
  expect(master.onStat).toHaveBeenCalledWith("n2"); // quem age fica em destaque
  expect(box.querySelector('[aria-label^="Mapa do combate"]').getAttribute("aria-label")).toContain("2 fichas");
  expect(autoPins(allies, enemies)).toHaveLength(4);
  await close();
});

it("Extras liga a HUD: a do mestre na conta, a do jogador no modelo do painel", async () => {
  for (const [player, key, want] of [[false, "aniq.combatView", '"hud":true'], [true, "aniq.playerCombatLayout", "hud"]]) {
    const { close } = await put(<CombatPanelSettings open onClose={() => {}} player={player} />);
    const dialog = document.querySelector('[role="dialog"]');
    await act(async () => [...dialog.querySelectorAll('[role="tab"]')].at(-1).click());
    await act(async () => dialog.querySelector('[aria-label="HUD no mapa"]').click());
    expect(localStorage.getItem(key)).toContain(want);
    await close();
  }
});
