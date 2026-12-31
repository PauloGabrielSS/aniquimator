// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import BattleHud, { mainFoe } from "../../src/components/battle/BattleHud";
import { autoPins } from "../../src/libs/scenes";
import { roundState } from "../../src/components/battle/RoundPanel";
import { getAim, setAim } from "../../src/lib/aim";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
delete Element.prototype.animate;
afterEach(() => setAim(null));
const chars = new Map([["a", { id: "a", name: "Lia", info: {} }], ["b", { id: "b", name: "Bram", info: {} }]]);
const vit = (hp) => ({ v: { hp, mp: [20, 50] }, c: [] });
const base = { round: 3, side: "pc", openedAt: 1, clocks: [], log: [], actions: [], turn: { pc: "a" }, party: [{ id: "a", mine: true, state: vit([45, 60]) }, { id: "b", state: vit([20, 80]) }], npcs: [{ key: "n1", name: "Serpe", state: "hurt" }, { key: "n2", name: "Lacaio", state: "ok", hp: [10, 30] }] };

async function show(battle, more = {}) {
  const { allies, enemies } = roundState(battle, chars);
  const data = new Map([...battle.party.map((m) => [`pc:${m.id}`, m]), ...battle.npcs.map((n) => [n.key, n])]);
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  const onOpen = vi.fn();
  await act(async () => root.render(<MemoryRouter><BattleHud battle={battle} chars={chars} data={data} allies={allies} enemies={enemies} mine={[]} view={{}} bref="g~e" groupId="g" onOpen={onOpen} onFull={() => {}} onBare={() => {}} sideText="Vez dos jogadores" {...more} /></MemoryRouter>));
  return { box, onOpen, close: () => act(async () => (root.unmount(), box.remove())) };
}

it("quem está na vez fica na carta maior, e a carta abre o personagem", async () => {
  const { box, onOpen, close } = await show(base);
  const card = (n) => box.querySelector(`[aria-label="Grupo"] button[aria-label^="${n}"]`);
  expect(card("Lia").getAttribute("aria-label")).toContain("na vez");
  expect(card("Lia").parentElement.className).toContain("@4xl:w-36");
  expect(card("Bram").parentElement.className).not.toContain("@4xl:w-36");
  expect(card("Bram").getAttribute("aria-label")).toContain("em crise");
  await act(async () => card("Bram").click());
  expect(onOpen).toHaveBeenCalledWith({ pc: "b" });
  await close();
});

it("sem PV liberados, o adversário mostra só o estado; mirar troca o destaque", async () => {
  const { box, close } = await show(base);
  const foe = () => box.querySelector('[aria-label="Adversários"]');
  expect(foe().textContent).toContain("Ferido");
  expect(foe().querySelector('[aria-label^="PV"]')).toBeNull();
  await act(async () => foe().querySelector('[aria-label="Mirar em Lacaio"]').click());
  expect(getAim()).toBe("n2");
  expect(foe().querySelector('[aria-label="PV 10 de 30"]')).toBeTruthy();
  await close();
});

it("sem mapa do mestre todos aparecem; tocar no token abre o menu curto, e o botão direito, o completo", async () => {
  const menu = vi.fn(() => null);
  const { box, close } = await show(base, { menu });
  const map = box.querySelector('[role="img"][aria-label^="Mapa do combate"]');
  expect(map.getAttribute("aria-label")).toContain("4 fichas");
  const serpe = map.querySelector('[data-token="n1"]');
  await act(async () => serpe.click());
  expect(menu).toHaveBeenLastCalledWith("n1", false);
  await act(async () => serpe.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })));
  expect(menu).toHaveBeenLastCalledWith("n1", true);
  await close();
});

it("tela cheia sai da página, e o mapa do mestre é respeitado", async () => {
  const { box, close } = await show({ ...base, board: { bg: "none", pins: [{ k: "pc:a", x: 10, y: 20 }] } }, { full: true });
  expect(box.textContent).toBe("");
  expect(document.body.querySelector('[aria-label="Mapa do combate com 1 ficha"]')).toBeTruthy();
  await close();
});

it("posições automáticas e adversário em destaque", () => {
  const w = (key, status) => ({ key, status });
  const pins = autoPins([w("a")], Array.from({ length: 12 }, (_, i) => w(`n${i}`)));
  expect(pins.every((p) => p.x > 5 && p.x < 95)).toBe(true);
  const foes = [w("x", "down"), w("y", "wait"), w("z", "now")];
  expect(mainFoe(foes, null).key).toBe("z");
  expect(mainFoe(foes.slice(0, 2), null).key).toBe("y");
  expect(mainFoe(foes, "y").key).toBe("y");
  expect(mainFoe([], null)).toBeNull();
});
