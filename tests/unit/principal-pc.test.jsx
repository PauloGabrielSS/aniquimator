// @vitest-environment happy-dom
import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { TooltipProvider } from "../../src/components/ui/tooltip";
import { newPlayer } from "../../src/libs/newPlayer";

vi.mock("@local-db/groups", async (real) => ({ ...(await real()), useGroups: () => ({ groups: [], loaded: true }) }));
const { default: SheetHome } = await import("../../src/components/player/playerSheet/SheetHome");
const { default: SheetVitals } = await import("../../src/components/player/playerSheet/SheetVitals");
const { default: QuickActions } = await import("../../src/components/player/playerSheet/QuickActions");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {} });
let now;
function Sheet({ start, can = true, editing = false }) {
  const [p, setP] = useState(start);
  now = p;
  const set = can ? setP : undefined;
  return (
    <>
      <SheetVitals player={p} setPlayer={set} />
      <SheetHome player={p} setPlayer={set} isEditMode={can} editing={editing} />
      <QuickActions desk player={p} setPlayer={set} isEditMode={can} />
    </>
  );
}
const put = async (props) => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<TooltipProvider><MemoryRouter><Sheet {...props} /></MemoryRouter></TooltipProvider>));
  return { box, close: () => act(async () => (root.unmount(), box.remove())) };
};
const hero = () => {
  const p = newPlayer({ uid: "u", name: "Kaito" });
  return { ...p, id: "c", name: "Kaito", lvl: 30, statuses: { slow: true }, affinities: { fire: "im" }, info: { ...p.info, identity: "Espadachim", theme: "Vingança", origin: "Altária", fabulapoints: 3, zenit: 500, exp: 7 }, stats: { hp: { current: 40, max: 95 }, mp: { current: 60, max: 80 }, ip: { current: 4, max: 6 } } };
};
const by = (root, label) => root.querySelector(`[aria-label="${label}"]`);
const click = (b) => act(async () => b.click());
const text = (root, t) => [...root.querySelectorAll("button")].find((b) => b.textContent.trim() === t);

it("a barra do alto é o único lugar dos números e ajusta PV, Fabula e zênites no balão", async () => {
  const { box, close } = await put({ start: hero() });
  const vitals = by(box, "Estado do personagem");
  expect(vitals.textContent).toContain("40/ 95");
  expect(box.querySelector('[data-slot="character-overview"]').textContent).not.toMatch(/Zênites|\/ 95|Fabula/);
  await click(by(box, "Pontos de Vida: 40 de 95. Ajustar"));
  await click(by(document, "Tirar 10 PV"));
  expect(now.stats.hp.current).toBe(30);
  await click(text(by(document, "Ajustar Pontos de Vida"), "Cheio"));
  expect(now.stats.hp.current).toBe(95);
  await click(by(box, "3 Pontos de Fabula. Ajustar"));
  await click(by(document, "Somar 1 Ponto de Fabula"));
  expect(now.info.fabulapoints).toBe(4);
  await click(by(box, "500 zênites. Ganhar ou gastar"));
  const input = by(document, "Valor em zênites");
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "120");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await click(text(by(document, "Ganhar ou gastar zênites"), "Gastar"));
  expect(now.info.zenit).toBe(380);
  await close();
});

it("o Status deixa as condições à vista, põe e tira no toque, e o ± liga − e + nos atributos", async () => {
  const { box, close } = await put({ start: hero() });
  const state = () => by(box, "Status");
  const conds = () => by(box, "Condições");
  expect(conds().querySelectorAll("button")).toHaveLength(6);
  expect(by(box, "Lento").getAttribute("aria-pressed")).toBe("true");
  expect(by(box, "Atordoado").getAttribute("aria-pressed")).toBe("false");
  // As afinidades ficam numa linha própria do card, não no Status.
  expect(by(box, "Afinidades de dano").querySelectorAll("button")).toHaveLength(9);
  expect(by(box, "Afinidades de dano").textContent).toContain("IM");
  await click(by(box, "Lento"));
  expect(now.statuses.slow).toBe(false);
  await click(by(box, "Atordoado"));
  expect(now.statuses.dazed).toBe(true);
  expect(by(box, "Aumentar VIG")).toBeNull();
  await click(by(box, "Aumentar ou diminuir atributos"));
  await click(by(box, "Diminuir VIG"));
  expect(now.statuses.migUp).toBe(-1);
  await click(by(box, "Aumentar VIG"));
  expect(now.statuses.migUp).toBe(false);
  await click(by(box, "Aumentar VIG"));
  expect(now.statuses.migUp).toBe(1);
  expect(state().querySelector(`button[aria-label*="VIG"]`)).toBeTruthy(); // efeito: só o ícone, com o nome no rótulo
  await click(by(box, "Aumentar ou diminuir atributos"));
  expect(by(box, "Aumentar VIG")).toBeNull();
  await close();
});

it("as poções ficam nas Ações rápidas, e quem só vê a ficha não tem botões de ajuste", async () => {
  const a = await put({ start: hero() });
  for (const p of ["Elixir", "Remédio", "Tônico"]) expect(a.box.textContent).toContain(p);
  await a.close();
  const b = await put({ start: hero(), can: false });
  expect(by(b.box, "Estado do personagem").querySelector("button")).toBeNull();
  expect(by(b.box, "Condições")).toBeNull();
  expect(by(b.box, "Status").textContent).toContain("Lento");
  await b.close();
});

it("a lateral recolhida mostra só os ícones, e cada um faz a ação", async () => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  const spell = { name: "Ignis", spellType: "default", mp: 10, isOffensive: true, showInPlayerSheet: true, maxTargets: 1 };
  const start = { ...hero(), classes: [{ name: "Elementalist", lvl: 1, skills: [], spells: [spell] }] };
  let opened = 0;
  const Rail = () => {
    const [p, setP] = useState(start);
    return <QuickActions desk mini onMini={() => opened++} player={p} setPlayer={setP} isEditMode />;
  };
  await act(async () => root.render(<TooltipProvider><MemoryRouter><Rail /></MemoryRouter></TooltipProvider>));
  const rail = by(box, "Ações rápidas");
  expect(rail.textContent).not.toContain("Ignis");
  await click(rail.querySelector('[aria-label^="Preparar Ignis"]'));
  expect(document.querySelector('[data-slot="popover-content"]').textContent).toContain("Ignis");
  await click(by(rail, "Abrir as ações rápidas"));
  expect(opened).toBe(1);
  await act(async () => (root.unmount(), box.remove()));
});

it("as defesas mostram a armadura em uso e se o total está acima ou abaixo do natural", async () => {
  const start = { ...hero(), statuses: {}, armor: [{ name: "Traje de seda", def: 0, mdef: 2, init: -1, martial: false, isEquipped: true }] };
  const { box, close } = await put({ start, can: false });
  const home = box.querySelector('[data-slot="character-overview"]');
  expect(home.querySelectorAll('[aria-label="Equipado: Traje de seda"]').length).toBe(3);
  expect(by(home, "Acima do natural: 2")).toBeTruthy();
  expect(by(home, "Abaixo do natural: 1")).toBeTruthy();
  await close();
});

it("embaixo do retrato cabem as sete classes do nível 50, numa linha só de emblemas", async () => {
  const names = ["Arcanist", "Chimerist", "Darkblade", "Elementalist", "Entropist", "Fury", "Guardian"];
  const classes = names.map((name, i) => ({ name, lvl: i < 4 ? 10 : 3, skills: [], spells: [] }));
  const few = await put({ start: { ...hero(), classes: classes.slice(0, 2) }, can: false });
  expect(by(few.box, "Classes").querySelector("button").getAttribute("aria-label")).toMatch(/^Arcanista?, nível 10/);
  await few.close();
  const all = await put({ start: { ...hero(), lvl: 50, classes }, can: false });
  const list = by(all.box, "Classes");
  expect(list.children.length).toBe(7);
  expect(list.textContent).toBe(""); // só os emblemas, sem números
  await all.close();
});

it("as classes vão da maior para a menor, e o + só aparece quando dá para começar outra", async () => {
  const cls = (name, lvl) => ({ name, lvl, skills: [], spells: [] });
  const labels = (box) => [...by(box, "Classes").querySelectorAll("button")].map((b) => b.getAttribute("aria-label").replace(/:.*/, ""));
  const a = await put({ start: { ...hero(), lvl: 30, classes: [cls("Fury", 3), cls("Guardian", 10)] } });
  expect(labels(a.box)[0]).toMatch(/nível 10/);
  expect(labels(a.box).at(-1)).toBe("Adicionar classe");
  await click(by(a.box, "Adicionar classe"));
  expect(document.querySelector('[role="dialog"]').textContent).toContain("Escolha uma classe");
  await a.close();
  const full = await put({ start: { ...hero(), lvl: 13, classes: [cls("Fury", 3), cls("Guardian", 10)] } });
  expect(labels(full.box)).not.toContain("Adicionar classe");
  await full.close();
});
