// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { TooltipProvider } from "../../src/components/ui/tooltip";

const db = vi.hoisted(() => {
  const characters = [{ id: "a", uid: "u", name: "Lia", lvl: 5, info: {} }, { id: "b", uid: "v", name: "Bram", lvl: 5, info: {} }];
  return {
    group: { id: "g", name: "Mesa", members: [], characters, effects: [] },
    battle: { title: "Ponte", round: 1, side: "pc", openedAt: 1, clocks: [], log: [], actions: [], hits: [], party: [{ id: "a", mine: true, state: { v: { hp: [30, 40], mp: [10, 50] }, c: ["slow"] } }, { id: "b", state: {} }], npcs: [{ key: "n1", name: "Serpe", state: "ok", conds: [] }], board: { bg: "none", pins: [{ k: "pc:a", x: 50, y: 50 }] } },
  };
});
vi.mock("@local-db/battles", async (real) => ({ ...(await real()), useBattle: () => ({ battle: db.battle, loaded: true }), useMyBattle: () => null }));
vi.mock("@local-db/groups", async (real) => ({ ...(await real()), GROUPS_AVAILABLE: true, useGroup: () => ({ group: db.group, loaded: true }), useGroups: () => ({ groups: [db.group], loaded: true }) }));
vi.mock("@local-db/hooks-auth", async (real) => ({ ...(await real()), useAuthState: () => [{ uid: "u" }, false] }));
vi.mock("@local-db/hooks-firestore", async (real) => ({ ...(await real()), useDocumentData: () => [undefined, false], useCollectionData: () => [[], false] }));
const { default: PlayerCombat } = await import("../../src/routes/battle/PlayerCombat");
const { setCombatView } = await import("../../src/lib/combatView");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {} });

it("a tela inteira do jogador abre na HUD, vai e volta da tela cheia e troca de modelo", async () => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<TooltipProvider><MemoryRouter><PlayerCombat groupId="g" encounterId="e" bare /></MemoryRouter></TooltipProvider>));
  const hud = () => document.querySelector('[aria-label="Combate no mapa"]');
  expect(box.contains(hud())).toBe(true);
  expect(hud().textContent).toContain("Bram");
  await act(async () => hud().querySelector('[aria-label="Tela cheia"]').click());
  expect(box.contains(hud())).toBe(false);
  expect(document.querySelector('[aria-label="Turnos"]').className).toContain("z-[1120]");
  await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
  expect(box.contains(hud())).toBe(true);
  await act(async () => hud().querySelector('[aria-label="Grupo"] button[aria-label^="Bram"]').click());
  expect(document.querySelector('[role="dialog"]').textContent).toContain("Bram");
  // A própria ficha abre numa janela: minimiza sem fechar, volta e vai para o lado do mapa.
  await act(async () => document.querySelector('[role="dialog"] [data-slot="dialog-close"], [role="dialog"] button[aria-label="Fechar"]').click());
  await act(async () => hud().querySelector('[aria-label="Grupo"] button[aria-label^="Lia"]').click());
  const win = () => document.querySelector("[data-sheet-window]");
  expect(win().getAttribute("aria-label")).toBe("Lia");
  await act(async () => win().querySelector('[aria-label="Minimizar"]').click());
  expect(win().hidden).toBe(true);
  await act(async () => document.querySelector('[title="Voltar à ficha"]').click());
  expect(win().hidden).toBe(false);
  await act(async () => win().querySelector('[aria-label="Pôr ao lado do mapa"]').click());
  expect(win()).toBeNull();
  expect(box.querySelector('aside[aria-label="A sua ficha"]')).toBeTruthy();
  await act(async () => setCombatView({ hudMode: "never" }));
  expect(hud()).toBeNull();
  await act(async () => root.unmount());
});
