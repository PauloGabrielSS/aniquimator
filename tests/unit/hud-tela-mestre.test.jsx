// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { TooltipProvider } from "../../src/components/ui/tooltip";

const db = vi.hoisted(() => {
  const npc = { id: "f1", uid: "u", name: "Serpe", lvl: 5, species: "Beast", attributes: { dexterity: 8, insight: 8, might: 8, will: 8 }, affinities: {}, attacks: [], spells: [] };
  return {
    npcs: [npc],
    enc: { id: "e1", uid: "u", name: "Ponte", round: 1, private: false, first: "pc", party: [{ id: "a", groupId: "g" }], board: { bg: "url", url: "https://x.test/m.png", pins: [{ k: "n1", x: 40, y: 40 }] }, selectedNPCs: [{ id: "f1", combatId: "n1", combatStats: { currentHp: 10, currentMp: 5, turns: [false], statusEffects: ["slow"] } }], clocks: [], notes: [], logs: [] },
    groups: [{ id: "g", name: "Mesa", isOwner: true, members: [], characters: [{ id: "a", name: "Lia", lvl: 5, info: {} }] }],
    user: { uid: "u" },
  };
});
vi.mock("@local-db/hooks-firestore", async (real) => ({ ...(await real()), useDocumentData: () => [db.enc, false], useCollectionData: () => [db.npcs, false] }));
vi.mock("@local-db/hooks-auth", async (real) => ({ ...(await real()), useAuthState: () => [db.user, false] }));
vi.mock("@local-db/firestore", async (real) => ({ ...(await real()), getDocs: async () => ({ docs: db.npcs.map((n) => ({ id: n.id, data: () => n })) }), getDoc: async () => ({ exists: () => true, id: "f1", data: () => db.npcs[0] }), setDoc: async () => {}, updateDoc: async () => {} }));
vi.mock("@local-db/groups", async (real) => ({ ...(await real()), useGroups: () => ({ groups: db.groups, loaded: true }) }));
const { default: CombatSimulator } = await import("../../src/routes/combat/combatSimulator");
const { setCombatView } = await import("../../src/lib/combatView");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {} });
Element.prototype.scrollIntoView ??= () => {};

it("a tela inteira do mestre abre com a HUD, abre a ficha ao lado e volta aos blocos", async () => {
  expect(localStorage.getItem("aniq.combatView")).toBeNull(); // nada escolhido: a HUD entra porque há mapa
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<TooltipProvider><MemoryRouter initialEntries={["/combat-sim/e1"]}><Routes><Route path="/combat-sim/:id" element={<CombatSimulator />} /></Routes></MemoryRouter></TooltipProvider>));
  await act(async () => new Promise((r) => setTimeout(r, 50)));
  const hud = () => box.querySelector('[aria-label="Combate no mapa"]');
  expect(hud(), box.textContent.slice(0, 300)).toBeTruthy();
  expect(hud().textContent).toContain("Lia");
  expect(hud().querySelector('[aria-label="Mapa do combate com 1 ficha"]')).toBeTruthy();
  expect(hud().textContent).toContain("1 fora do mapa");
  // Só o mapa: some tudo, inclusive a barra de turnos, e volta no mesmo botão.
  await act(async () => hud().querySelector('[aria-label="Só o mapa: esconder a HUD"]').click());
  expect(hud().querySelector('[aria-label="Grupo"]')).toBeNull();
  expect(document.querySelector('[aria-label="Turnos"]')).toBeNull();
  await act(async () => hud().querySelector('[aria-label="Mostrar a HUD de novo"]').click());
  expect(hud().querySelector('[aria-label="Grupo"]')).toBeTruthy();
  // Menu do token.
  await act(async () => hud().querySelector('[data-token="n1"]').dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })));
  expect(document.querySelector('[role="menu"]').textContent).toContain("Tamanho do token");
  await act(async () => [...document.querySelectorAll('[role="menuitem"]')].find((b) => b.textContent.includes("Tirar do mapa")).click());
  expect(hud().textContent).toContain("2 fora do mapa");
  // Desfazer e refazer no mapa, pelo botão e pelo teclado.
  await act(async () => hud().querySelector('[aria-label="Desfazer no mapa"]').click());
  expect(hud().querySelector('[data-token="n1"]').style.left).toBe("40%");
  await act(async () => hud().querySelector('[aria-label="Refazer no mapa"]').click());
  expect(hud().querySelector('[data-token="n1"]')).toBeNull();
  await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true })));
  expect(hud().querySelector('[data-token="n1"]')).toBeTruthy();
  await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "y", ctrlKey: true })));
  expect(hud().querySelector('[data-token="n1"]')).toBeNull();
  await act(async () => [...hud().querySelectorAll("button")].find((b) => b.textContent === "Serpe").click());
  await act(async () => new Promise((r) => setTimeout(r, 50)));
  expect(hud().parentElement.nextElementSibling?.textContent).toContain("Serpe");
  await act(async () => hud().querySelector('[aria-label="Dano ou cura em Serpe"]').click());
  expect(document.querySelector('[role="dialog"]')).toBeTruthy();
  await act(async () => document.querySelector('[role="dialog"] [data-slot="dialog-close"]').click());
  // As opções de tamanho abrem fora do menu, que cortaria o que passa da borda.
  await act(async () => [...hud().querySelectorAll("button")].find((b) => b.textContent.trim() === "Pôr todos").click());
  await act(async () => hud().querySelector('[data-token="n1"]').dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })));
  await act(async () => [...document.querySelectorAll('[role="menuitem"]')].find((b) => b.textContent.includes("Tamanho do token")).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
  const sizes = [...document.querySelectorAll('[role="menuitemradio"]')];
  expect(sizes.map((x) => x.textContent)).toEqual(["Normal", "Grande", "Enorme", "Colossal"]);
  expect(sizes[0].closest('[data-slot="dropdown-menu-content"]')).toBeNull();
  await act(async () => sizes[1].click());
  // Encerrar o combate sem sair do mapa, e começar outro.
  const press = (root_, text) => act(async () => [...root_.querySelectorAll("button")].find((b) => b.textContent.trim() === text).click());
  await press(hud(), "Encerrar combate");
  await press(document, "Encerrar e voltar ao cenário");
  expect(document.querySelector('[aria-label="Turnos"]')).toBeNull();
  expect(hud().querySelectorAll("[data-token]").length).toBe(2);
  expect(document.querySelector('[aria-label="Cenário"]').textContent).toContain("Explorando o cenário");
  // Iniciar abre a janela com tudo do combate; nada muda até confirmar.
  await press(document, "Iniciar confronto");
  const dialog = () => document.querySelector('[role="dialog"]');
  for (const x of ["Adversários", "Quem luta", "Quem começa", "Configurações do combate"]) expect(dialog().textContent).toContain(x);
  expect(document.querySelector('[aria-label="Turnos"]')).toBeNull();
  await act(async () => dialog().querySelector('[aria-label="Pôr Serpe no combate"]').click());
  await press(dialog(), "Começar o combate");
  expect(document.querySelector('[aria-label="Turnos"]').textContent).not.toContain("Quem começa?");
  expect(hud().querySelectorAll("[data-token]").length).toBe(3); // o novo entrou no mapa
  await act(async () => setCombatView({ hudMode: "never" }));
  expect(hud()).toBeNull();
  await act(async () => root.unmount());
});
