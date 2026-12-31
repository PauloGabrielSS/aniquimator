// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import BattleHud from "../../src/components/battle/BattleHud";
import { roundState } from "../../src/components/battle/RoundPanel";
import CombatPanelSettings from "../../src/components/combatSim/CombatPanelSettings";
import { masterBattle } from "../../src/libs/masterHud";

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

it("na HUD do mestre, tocar abre a ficha e há dano e ações", async () => {
  const chars = new Map([["a", { id: "a", name: "Lia", info: {} }], ["b", { id: "b", name: "Bram", info: {} }]]);
  const b = masterBattle(enc, npcs, {}, "npc");
  const { allies, enemies } = roundState(b, chars);
  const master = { board: undefined, tokens: [{ key: "n1", name: "Serpe", side: "npc" }, { key: "n2", name: "Espião", side: "npc", hidden: true }], onPins: vi.fn(), onStat: vi.fn(), onActions: vi.fn(), selected: null };
  const onOpen = vi.fn();
  const { box, close } = await put(<BattleHud battle={b} chars={chars} data={new Map(b.npcs.map((n) => [n.key, n]))} allies={allies} enemies={enemies} mine={[]} view={{}} onOpen={onOpen} onFull={() => {}} onBare={() => {}} sideText="" master={master} />);
  await act(async () => box.querySelector('[aria-label="Abrir a ficha de Serpe"]').click());
  expect(onOpen).toHaveBeenCalledWith({ npc: "n1" });
  await act(async () => box.querySelector('[aria-label="Dano ou cura em Espião"]').click());
  expect(master.onStat).toHaveBeenCalledWith("n2"); // quem age fica em destaque
  expect(box.querySelector('[aria-label^="Mapa do combate"]').getAttribute("aria-label")).toContain("2 fichas");
  await close();
});

it("a HUD tem a sua categoria nas configurações, com a barra lateral", async () => {
  const { close } = await put(<CombatPanelSettings open onClose={() => {}} player />);
  const dialog = document.querySelector('[role="dialog"]');
  await act(async () => [...dialog.querySelectorAll('[role="tab"]')].find((b) => b.textContent.includes("HUD")).click());
  expect(dialog.querySelector('[aria-label="Barra lateral"] [aria-checked="true"]').textContent).toContain("Ao passar o mouse");
  const mode = dialog.querySelector('[aria-label="HUD no mapa"]');
  expect(mode.querySelector('[aria-checked="true"]').textContent).toContain("Com mapa");
  await act(async () => [...mode.querySelectorAll("button")].at(-1).click());
  expect(localStorage.getItem("aniq.combatView")).toContain('"hudMode":"never"');
  expect(dialog.querySelector('[aria-label="Painel sem a HUD"]')).toBeTruthy();
  await close();
});
