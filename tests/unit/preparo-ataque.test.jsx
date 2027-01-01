// @vitest-environment happy-dom
import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "../../src/components/ui/tooltip";
import { newPlayer } from "../../src/libs/newPlayer";
import { getEquipment } from "../../src/libs/playerEquipment";
import { equipDiff } from "../../src/libs/equipCompare";

const shared = vi.hoisted(() => []);
vi.mock("@local-db/groups", async (real) => ({ ...(await real()), useGroups: () => ({ groups: [], loaded: true }), shareRoll: (_, r) => shared.push(r) }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {} });
const P = "../../src/components/player/playerSheet/";
const { default: EquipmentPanel } = await import(P + "EquipmentPanel");
const { CastPanel } = await import(P + "PlayerSpells");

const sword = { name: "Espada", category: "Sword", att1: "dexterity", att2: "might", prec: 1, damage: 10, type: "physical", hands: 1, melee: true, isEquipped: true };
const base = newPlayer({ uid: "u", name: "Blaze" });
const hero = {
  ...base, id: "c", lvl: 14, weapons: [sword], stats: { hp: { current: 90, max: 90 }, mp: { current: 50, max: 80 }, ip: { current: 3, max: 6 } },
  info: { ...base.info, fabulapoints: 2, bonds: [{ name: "Lia", admiration: true, loyality: true }] },
};
let root, now;
const put = async (start, draw) => {
  const box = document.body.appendChild(document.createElement("div"));
  root = createRoot(box);
  function Sheet() {
    const [p, set] = useState(start);
    now = p;
    return draw(p, set);
  }
  await act(async () => root.render(<MemoryRouter><TooltipProvider><Sheet /></TooltipProvider></MemoryRouter>));
};
const button = (re) => [...document.querySelectorAll("button")].find((b) => re.test(b.getAttribute("aria-label") || b.textContent));
const click = (re) => act(async () => button(re).click());
afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  document.body.innerHTML = "";
  shared.length = 0;
});

it("sempre há o ataque desarmado, uma vez só, e ele não entra na comparação de equipamento", () => {
  const names = (p) => getEquipment(p).weapons.map((w) => w.name);
  expect(names(hero)).toEqual(["Espada", "Unarmed Strike"]);
  expect(names({ ...hero, weapons: [] })).toEqual(["Unarmed Strike"]);
  expect(names({ ...base, weapons: [{ ...sword, name: "Unarmed Strike" }] })).toEqual(["Unarmed Strike"]);
  const rows = equipDiff(hero, { ...hero, weapons: [{ ...sword, name: "Machado", damage: 14 }] });
  expect(rows.some((r) => r.label === "Dano")).toBe(true);
});

it("fora do combate, a arma é preparada na ilha e o Laço gasta 1 Ponto de Fabula", async () => {
  await put(hero, (p, set) => <EquipmentPanel player={p} setPlayer={set} isEditMode slots />);
  await click(/Preparar ataque com Espada/);
  expect(shared).toHaveLength(0);
  await click(/^Evocar Laço$/);
  await click(/^Lia\+2$/);
  expect(now.info.fabulapoints).toBe(2); // só gasta ao rolar
  await click(/Atacar/);
  expect(now.info.fabulapoints).toBe(1);
  const [a, b] = shared[0].dice;
  expect(shared[0].total).toBe(a.value + b.value + 1 + 2);
  expect(shared[0].title).toContain("Laço com Lia");
});

it("sem Pontos de Fabula, o Laço não pode ser evocado", async () => {
  await put({ ...hero, info: { ...hero.info, fabulapoints: 0 } }, (p, set) => <EquipmentPanel player={p} setPlayer={set} isEditMode slots />);
  await click(/Preparar ataque com Espada/);
  await click(/^Evocar Laço$/);
  expect(button(/^Lia\+2$/).disabled).toBe(true);
});

it("feitiço ofensivo também evoca o Laço antes do teste", async () => {
  const spell = { name: "Clarão", spellType: "default", isOffensive: true, mp: 10, maxTargets: 1, description: "", attr1: "insight", attr2: "willpower" };
  await put(hero, (p, set) => <CastPanel spell={spell} player={p} setPlayer={set} onClose={() => {}} useMp useIp={false} />);
  await click(/^Evocar Laço$/);
  await click(/^Lia\+2$/);
  await click(/Lançar e rolar/);
  expect(now.info.fabulapoints).toBe(1);
  expect(now.stats.mp.current).toBe(40);
  const [a, b] = shared[0].dice;
  expect(shared[0].total - a.value - b.value).toBe(2);
});

it("depois de rolar, o Laço também gasta 1 Ponto de Fabula e só vale um", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0.5); // nunca falha crítica
  const two = { ...hero, info: { ...hero.info, bonds: [...hero.info.bonds, { name: "Rui", admiration: true }] } };
  await put(two, (p, set) => <EquipmentPanel player={p} setPlayer={set} isEditMode slots />);
  await click(/Preparar ataque com Espada/);
  await click(/Atacar/);
  await act(async () => new Promise((r) => setTimeout(r, 700)));
  await click(/^\s*Lia \+2$/);
  expect(now.info.fabulapoints).toBe(1);
  expect(shared.at(-1).total - shared[0].total).toBe(2);
  expect(button(/Rui \+1/).disabled).toBe(true);
  vi.restoreAllMocks();
});
