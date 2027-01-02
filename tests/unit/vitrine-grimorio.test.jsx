// @vitest-environment happy-dom
import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { TooltipProvider } from "../../src/components/ui/tooltip";
import { newPlayer } from "../../src/libs/newPlayer";
import { SYMBOLS } from "../../src/libs/symbolSigils";

vi.mock("@local-db/groups", async (real) => ({ ...(await real()), useGroups: () => ({ groups: [], loaded: true }) }));
const { default: PlayerSkills } = await import("../../src/components/player/playerSheet/PlayerSkills");
const { default: PlayerSymbol } = await import("../../src/components/player/playerSheet/PlayerSymbol");
const { default: PlayerSpells } = await import("../../src/components/player/playerSheet/PlayerSpells");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {} });

const [one, two] = Object.keys(SYMBOLS);
const skill = (skillName, currentLvl = 1) => ({ skillName, currentLvl, maxLvl: 5, description: "Texto." });
const spell = (name, o = {}) => ({ name, spellType: "default", mp: 20, maxTargets: 1, description: `Texto de ${name}.`, attr1: "insight", attr2: "willpower", ...o });
const hero = {
  ...newPlayer({ uid: "u", name: "Blaze" }), id: "c", lvl: 14, stats: { hp: { current: 40, max: 90 }, mp: { current: 64, max: 80 }, ip: { current: 3, max: 6 } },
  classes: [
    { name: "Shikai", lvl: 4, skills: [skill("Corte Solar")], spells: [spell("Aceleração"), spell("Clarão", { isOffensive: true })] },
    { name: "Symbolist", lvl: 10, skills: [skill("Symbolism", 2)], spells: [{ spellType: "symbol", symbols: [{ name: one }, { name: two }], active: [{ id: "a", name: one, how: "ally", target: "Ayla" }] }] },
  ],
};
let now;
const put = async (El, props, start = hero) => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  const Box = () => { const [p, set] = useState(start); now = p; return <El player={p} setPlayer={set} isEditMode {...props} />; };
  await act(async () => root.render(<TooltipProvider><MemoryRouter><Box /></MemoryRouter></TooltipProvider>));
  return { box, close: () => act(async () => (root.unmount(), box.remove())) };
};
const click = (b) => act(async () => b.click());
const button = (root, t) => [...root.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(t));

it("a vitrine mostra a dominada primeiro, e escolher uma classe filtra as habilidades", async () => {
  const onOpenClass = vi.fn();
  const { box, close } = await put(PlayerSkills, { showcase: true, onOpenClass });
  const row = box.querySelector('[aria-label="Classes"]');
  expect(row.children[0].textContent).toContain("Dominada");
  expect(box.textContent).toContain("Symbolism");
  await click(button(row, "Shikai"));
  expect(box.textContent).toContain("Corte Solar");
  expect(box.textContent).not.toContain("Symbolism");
  await click(button(box, "Detalhes da classe"));
  expect(onOpenClass).toHaveBeenCalledWith(0); // o índice é o da ficha, não o da fila
  await close();
});

it("o grande círculo tem um encaixe por símbolo possível, com o ativo aberto no meio", async () => {
  const { box, close } = await put(PlayerSymbol);
  const circle = box.querySelector('ul[aria-label="Encaixes"]');
  expect(circle.children.length).toBe(3); // NP 2 + 1
  expect(circle.querySelectorAll("button").length).toBe(2); // o ativo e o primeiro vazio
  expect(box.querySelector('[aria-label="Portador"]').value).toBe("Ayla");
  await click(circle.querySelector('[aria-label="Preparar símbolo"]'));
  expect(box.textContent).toContain("Preparar símbolo · ação Inventário");
  await click(button(box, "Destruir"));
  expect(now.classes[1].spells[0].active).toEqual([]);
  expect(box.textContent).toContain("Nenhum símbolo ativo");
  await close();
});

it("os aprendidos ficam abertos embaixo, e o + prepara aquele símbolo", async () => {
  const { box, close } = await put(PlayerSymbol);
  const list = box.querySelector('[aria-label="Símbolos aprendidos"]');
  expect(list.querySelectorAll("li").length).toBe(2);
  expect(list.querySelector("li").textContent).toContain("em Ayla");
  await click(list.querySelector(`[aria-label="Preparar ${SYMBOLS[two].title}"]`));
  const pick = [...box.querySelectorAll("button")].find((b) => b.textContent === SYMBOLS[two].title && b.style.background);
  expect(pick).toBeTruthy();
  await close();
});

it("o grimório abre a página do feitiço escolhido e prepara nela", async () => {
  const { box, close } = await put(PlayerSpells, { book: true });
  // Ofensivos primeiro, e a página já abre no primeiro da lista.
  const list = box.textContent;
  expect(list.indexOf("Ofensivos")).toBeLessThan(list.indexOf("Clarão"));
  expect(list.indexOf("Clarão")).toBeLessThan(list.indexOf("Suporte1"));
  expect(list.indexOf("Suporte1")).toBeLessThan(list.indexOf("Aceleração"));
  expect(box.querySelector("article").textContent).toContain("Texto de Clarão.");
  await click(button(box, "Aceleração"));
  expect(box.querySelector("article").textContent).toContain("Texto de Aceleração.");
  expect(box.querySelectorAll("article").length).toBe(1);
  await click(button(box.querySelector("article"), "Preparar"));
  expect(button(box.querySelector("article"), "Fechar")).toBeTruthy();
  await close();
});

it("segurar o emblema abre os detalhes, com a barra só depois de um atraso; clique rápido só filtra", async () => {
  vi.useFakeTimers();
  const onOpenClass = vi.fn();
  const { box, close } = await put(PlayerSkills, { showcase: true, onOpenClass });
  const b = button(box.querySelector('[aria-label="Classes"]'), "Shikai");
  const fire = (type) => act(async () => b.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 })));
  const wait = (ms) => act(async () => vi.advanceTimersByTime(ms));
  await fire("pointerdown");
  await wait(150);
  expect(box.querySelector("[data-hold]")).toBeNull();
  await fire("pointerup");
  await fire("click");
  expect(b.getAttribute("aria-pressed")).toBe("true");
  await wait(1000);
  expect(onOpenClass).not.toHaveBeenCalled();
  await fire("pointerdown");
  await wait(300);
  expect(box.querySelector("[data-hold]")).toBeTruthy();
  await wait(450);
  expect(onOpenClass).toHaveBeenCalledWith(0);
  await fire("pointerup");
  await fire("click"); // o clique ao soltar não mexe no filtro
  expect(b.getAttribute("aria-pressed")).toBe("true");
  await close();
  vi.useRealTimers();
});

it("o + de nova classe só aparece com nível livre", async () => {
  const levels = hero.classes.reduce((n, c) => n + c.lvl, 0);
  const a = await put(PlayerSkills, { showcase: true });
  expect(!!button(a.box, "Nova classe")).toBe(levels < hero.lvl);
  await a.close();
  hero.lvl = levels + 2;
  const b = await put(PlayerSkills, { showcase: true });
  expect(button(b.box, "Nova classe")).toBeTruthy();
  await b.close();
  hero.lvl = levels;
});

it("as habilidades abrem como grimório: índice por uso e a página da escolhida, com o uso marcado nos dois", async () => {
  const mine = { ...hero, classes: [{ name: "Minha", isHomebrew: true, lvl: 5, skills: [
    { skillName: "Alarde", currentLvl: 1, maxLvl: 3, description: "Use uma ação para gritar.", use: "action" },
    { skillName: "Brio", currentLvl: 1, maxLvl: 1, description: "Uma vez por cena, você ignora uma condição.", use: "reaction" },
  ], spells: [] }] };
  const { box, close } = await put(PlayerSkills, { showcase: true }, mine);
  const page = () => box.querySelector("article");
  expect(page().getAttribute("aria-label")).toBe("Alarde"); // a primeira já vem aberta no PC
  const row = () => button(box.querySelector('[aria-label="Reações e gatilhos"]'), "Brio");
  await click(row());
  expect(page().textContent).toContain("ignora uma condição");
  await click(button(page(), "Marcar como usada"));
  expect(row().textContent).toContain("Usada");
  expect(page().querySelector("[data-full]")).toBeNull();
  await close();
});

it("botão direito no feitiço abre o menu: configurar grava no lugar certo e remover tira só ele", async () => {
  const { box, close } = await put(PlayerSpells, { book: true });
  const menu = async (name) => {
    await act(async () => button(box.querySelector('[aria-label="Shikai"]') || box, name).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 5, clientY: 5 })));
    return (label) => [...document.querySelectorAll('[role="menuitem"]')].find((x) => x.textContent.trim() === label);
  };
  await click((await menu("Clarão"))("Configurar"));
  const field = [...document.querySelectorAll('[role="dialog"] input')].find((x) => x.value === "Clarão");
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(field, "Clarão Maior");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await click([...document.querySelectorAll('[role="dialog"] button')].find((b) => b.textContent.trim().startsWith("Salvar")));
  const names = () => now.classes[0].spells.map((s) => s.name);
  expect(names()).toEqual(["Aceleração", "Clarão Maior"]);
  expect(now.classes[0].spells[1]).not.toHaveProperty("index");
  await click((await menu("Aceleração"))("Remover"));
  expect(names()).toEqual(["Clarão Maior"]);
  await close();
});

it("Adicionar cria um feitiço do zero na classe que lança feitiços, mesmo sem vaga", async () => {
  const { box, close } = await put(PlayerSpells, { book: true });
  const open = button(box, "Adicionar");
  await act(async () => open.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
  const items = [...document.querySelectorAll('[role="menuitem"]')];
  await click(items.find((x) => x.textContent.trim() === "Criar do zero"));
  await click([...document.querySelectorAll('[role="dialog"] button')].find((b) => b.textContent.trim().startsWith("Salvar")));
  expect(now.classes[0].spells.map((s) => s.name)).toEqual(["Aceleração", "Clarão", "Novo feitiço"]);
  await close();
});
