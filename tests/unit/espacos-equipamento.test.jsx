// @vitest-environment happy-dom
import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { TooltipProvider } from "../../src/components/ui/tooltip";
import { newPlayer } from "../../src/libs/newPlayer";

vi.mock("@local-db/groups", async (real) => ({ ...(await real()), useGroups: () => ({ groups: [], loaded: true }) }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {} });
const { default: EquipmentPanel } = await import("../../src/components/player/playerSheet/EquipmentPanel");

const weapon = (name, hands, isEquipped) => ({ name, hands, isEquipped, category: "Sword", melee: true, att1: "dexterity", att2: "might", prec: 1, damage: 8, type: "physical" });
const put = async (extra, edit = true) => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  const out = { box };
  function Host() {
    const [p, setP] = useState({ ...newPlayer({ uid: "u", name: "K" }), id: "c", ...extra });
    out.player = p;
    return <TooltipProvider><MemoryRouter><EquipmentPanel slots player={p} setPlayer={setP} isEditMode={edit} /></MemoryRouter></TooltipProvider>;
  }
  await act(async () => root.render(<Host />));
  out.close = () => act(async () => (root.unmount(), box.remove()));
  return out;
};
const names = (box) => [...box.querySelectorAll('[role="group"]')].map((g) => g.getAttribute("aria-label"));
const click = (el) => act(async () => el.click());

it("mostra cada espaço em uso ou livre; a arma de duas mãos ocupa as duas", async () => {
  const none = await put({});
  expect(names(none.box)).toEqual(["Mão principal: livre", "Mão secundária: livre", "Armadura: livre", "Acessório: livre"]);
  await none.close();
  const two = await put({ weapons: [weapon("Montante", 2, true)], accessories: [{ name: "Anel", isEquipped: true }] }, false);
  expect(names(two.box)).toEqual(["Duas mãos: em uso", "Armadura: livre", "Acessório: em uso"]);
  expect(two.box.textContent).not.toContain("Trocar");
  await two.close();
});

it("o espaço livre equipa o que cabe nele, e o escudo fica na segunda mão", async () => {
  const s = await put({ weapons: [weapon("Adaga", 1, true)], shields: [{ name: "Broquel", def: 1, mdef: 0, init: 0 }], armor: [{ name: "Túnica", def: 1, mdef: 2, init: -2 }] });
  expect(names(s.box).slice(0, 2)).toEqual(["Mão principal: em uso", "Mão secundária: livre"]);
  await click(s.box.querySelector('[aria-label="Mão secundária: livre"] button'));
  await click([...document.querySelectorAll("button")].find((b) => b.textContent.includes("Broquel")));
  expect(s.player.shields[0].isEquipped).toBe(true);
  expect(s.player.weapons[0].isEquipped).toBe(true);
  expect(names(s.box).slice(0, 2)).toEqual(["Mão principal: em uso", "Mão secundária: em uso"]);
  await s.close();
});

it("o ataque desarmado não ocupa a mão nem derruba o que a pessoa segura", async () => {
  const fist = { ...weapon("Unarmed Strike", 1, true), damage: 0 };
  const s = await put({ weapons: [fist, weapon("Adaga", 1, true), weapon("Foice", 1)] });
  expect(names(s.box).slice(0, 2)).toEqual(["Mão principal: em uso", "Mão secundária: livre"]);
  await click(s.box.querySelector('[aria-label="Mão secundária: livre"] button'));
  await click([...document.querySelectorAll("button")].find((b) => b.textContent.includes("Foice")));
  expect(s.player.weapons.map((w) => !!w.isEquipped)).toEqual([false, true, true]);
  await s.close();
});
