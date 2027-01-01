// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "../../src/components/ui/tooltip";
import { newPlayer } from "../../src/libs/newPlayer";

let groups = [];
vi.mock("@local-db/groups", async (real) => ({ ...(await real()), useGroups: () => ({ groups, loaded: true }) }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {} });
const E = "../../src/components/player/equipment/";
const { default: Projects } = await import(E + "Projects");
const { default: Technospheres } = await import(E + "Technospheres");

const hero = { ...newPlayer({ uid: "u", name: "Blaze" }), id: "c", lvl: 10, groups: ["g1"], classes: [{ name: "Tinkerer", lvl: 5, skills: [], spells: [] }] };
let root;
const put = async (el) => {
  const box = document.body.appendChild(document.createElement("div"));
  root = createRoot(box);
  await act(async () => root.render(<MemoryRouter><TooltipProvider>{el}</TooltipProvider></MemoryRouter>));
};
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = "";
});

it("aba Projetos sem nada: oferece criar e abre as escolhas", async () => {
  await put(<Projects player={hero} setPlayer={() => {}} isEditMode />);
  const btn = [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Criar projeto"));
  await act(async () => btn.click());
  expect(document.body.textContent).toContain("Novo projeto");
  expect(document.querySelector('[aria-label="Começar de um exemplo"]')).toBeTruthy();
});

const blocked = () => document.querySelector('[aria-label="Usar tecnosferas"]').disabled;
it.each([
  ["mesa sem liberação", [{ id: "g1", name: "Mesa", rules: {} }], true],
  ["mesa com liberação", [{ id: "g1", name: "Mesa", rules: { technospheres: true } }], false],
  ["ficha sem mesa", [], false],
])("tecnosferas: %s", async (_, list, want) => {
  groups = list;
  await put(<Technospheres player={hero} setPlayer={() => {}} isEditMode />);
  expect(blocked()).toBe(want);
  expect(document.body.textContent.includes("não liberou tecnosferas em Mesa")).toBe(want);
});
