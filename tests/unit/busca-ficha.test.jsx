// @vitest-environment happy-dom
import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { TooltipProvider } from "../../src/components/ui/tooltip";
import { newPlayer } from "../../src/libs/newPlayer";
import { SYMBOLS } from "../../src/libs/symbolSigils";

vi.mock("@local-db/groups", async (real) => ({ ...(await real()), useGroups: () => ({ groups: [], loaded: true }) }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {} });
const P = "../../src/components/player/playerSheet/";
const { default: SheetSearch } = await import(P + "SheetSearch");
const { default: PlayerSkills } = await import(P + "PlayerSkills");
const { default: PlayerSpells } = await import(P + "PlayerSpells");
const { default: PlayerSymbol } = await import(P + "PlayerSymbol");
const { PLACES, SheetPage } = await import(P + "SheetTabs");

const [sym] = Object.keys(SYMBOLS);
const skill = (skillName, o = {}) => ({ skillName, currentLvl: 1, maxLvl: 5, description: "Use uma ação para golpear.", use: "action", ...o });
const spell = (name) => ({ name, spellType: "default", mp: 20, maxTargets: 1, description: "Texto.", attr1: "insight", attr2: "willpower" });
const hero = {
  ...newPlayer({ uid: "u", name: "Blaze" }), id: "c", lvl: 14, stats: { hp: { current: 40, max: 90 }, mp: { current: 20, max: 80 }, ip: { current: 3, max: 6 } },
  armor: [{ name: "Túnica Azul", def: 1, mdef: 1, init: 0 }],
  notes: [{ name: "Mapa do porto", description: "Três docas." }],
  classes: [
    { name: "Shikai", lvl: 4, skills: [skill("Corte Solar"), skill("Vigília", { use: "passive" }), skill("Guarda Alta", { use: "reaction" })], spells: [spell("Aceleração"), spell("Clarão")] },
    { name: "Symbolist", lvl: 10, skills: [skill("Symbolism", { currentLvl: 2 })], spells: [{ spellType: "symbol", symbols: [{ name: sym }], active: [] }] },
  ],
};
let now, place;
const put = async () => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  function Sheet() {
    const [p, set] = useState(hero);
    const [at, setAt] = useState("gear");
    const [open, setOpen] = useState(true);
    now = p;
    place = at;
    const places = [...PLACES.slice(1), { key: "symbols", label: "Símbolos", icon: PLACES[1].icon }];
    const El = { skills: PlayerSkills, spells: PlayerSpells, symbols: PlayerSymbol }[at];
    return (
      <>
        <button id="abrir" onClick={() => setOpen(true)} />
        <SheetSearch open={open} onOpenChange={setOpen} player={p} setPlayer={set} places={places} onPlace={setAt} can locked />
        <main><SheetPage tab={places.find((o) => o.key === at)} pools={p.stats}>{El && <El player={p} setPlayer={set} isEditMode showcase book />}</SheetPage></main>
      </>
    );
  }
  await act(async () => root.render(<TooltipProvider><MemoryRouter><Sheet /></MemoryRouter></TooltipProvider>));
  return { main: box.querySelector("main"), again: () => act(async () => box.querySelector("#abrir").click()), close: () => act(async () => (root.unmount(), box.remove())) };
};
const find = async (text) => {
  const input = document.querySelector('[aria-label="Buscar na ficha"]');
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  return [...document.querySelectorAll('[role="option"]')];
};

it("acha pelo nome em qualquer aba e faz a ação", async () => {
  const s = await put();
  let [hit] = await find("clar");
  expect(hit.textContent).toContain("Clarão");
  expect(hit.textContent).toContain("Preparar");
  await act(async () => hit.click());
  expect(place).toBe("spells");
  expect(s.main.querySelector("article").textContent).toContain("Clarão");
  expect([...s.main.querySelectorAll("article button")].some((b) => b.textContent.includes("Fechar"))).toBe(true);

  await s.again();
  [hit] = await find("tunica"); // sem acento
  await act(async () => hit.click());
  expect(now.armor[0].isEquipped).toBe(true);

  await s.again();
  [hit] = await find(SYMBOLS[sym].title);
  await act(async () => hit.click());
  expect(place).toBe("symbols");
  expect(s.main.textContent).toContain("Preparar símbolo · ação Inventário");

  await s.again();
  [hit] = await find("porto");
  expect(hit.textContent).toContain("Abrir");
  expect((await find("zzzz")).length).toBe(0);
  await s.close();
});

it("desligar o gasto numa aba vale para as outras, e o topo mostra o frasco", async () => {
  const s = await put();
  await act(async () => (await find("Aceleração"))[0].click());
  const vial = () => s.main.querySelector('[role="switch"][aria-label^="Gastar PM"]');
  expect(vial().getAttribute("aria-label")).toContain("tem 20 de 80");
  await act(async () => vial().click());
  expect(vial().textContent).toContain("livre");
  const { useSpend } = await import("../../src/lib/spend");
  let seen;
  const Peek = () => ((seen = useSpend("c", "mp")[0]), null);
  const root = createRoot(document.createElement("div"));
  await act(async () => root.render(<Peek />));
  expect(seen).toBe(false);
  await act(async () => vial().click());
  expect(seen).toBe(true);
  await act(async () => root.unmount());
  await s.close();
});

it("os filtros das habilidades aparecem com a lupa", async () => {
  const s = await put();
  await act(async () => (await find("Habilidades"))[0].click());
  expect(s.main.textContent).toContain("Vigília");
  await act(async () => s.main.querySelector('[aria-label="Buscar habilidade"]').click());
  const ready = [...s.main.querySelectorAll('[aria-label="Filtros"] button')].find((b) => b.textContent === "Posso usar agora");
  await act(async () => ready.click());
  expect(s.main.textContent).toContain("Corte Solar");
  expect(s.main.textContent).not.toContain("Vigília");
  await s.close();
});

it("fechada, a busca não deixa nada na página (um bloco vazio afastava a página das abas)", async () => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<TooltipProvider><MemoryRouter><SheetSearch open={false} onOpenChange={() => {}} player={hero} setPlayer={() => {}} places={PLACES} onPlace={() => {}} can /></MemoryRouter></TooltipProvider>));
  expect(box.innerHTML).toBe("");
  await act(async () => root.unmount());
});
