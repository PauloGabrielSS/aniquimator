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
    enc: { id: "e1", uid: "u", name: "Ponte", round: 1, private: false, first: "pc", party: [{ id: "a", groupId: "g" }], selectedNPCs: [{ id: "f1", combatId: "n1", combatStats: { currentHp: 10, currentMp: 5, turns: [false], statusEffects: ["slow"] } }], clocks: [], notes: [], logs: [] },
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
delete Element.prototype.animate;
Element.prototype.scrollIntoView ??= () => {};

it("a tela inteira do mestre abre com a HUD, abre a ficha ao lado e volta aos blocos", async () => {
  setCombatView({ hud: true });
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<TooltipProvider><MemoryRouter initialEntries={["/combat-sim/e1"]}><Routes><Route path="/combat-sim/:id" element={<CombatSimulator />} /></Routes></MemoryRouter></TooltipProvider>));
  await act(async () => new Promise((r) => setTimeout(r, 50)));
  const hud = () => box.querySelector('[aria-label="Combate no mapa"]');
  expect(hud(), box.textContent.slice(0, 300)).toBeTruthy();
  expect(hud().textContent).toContain("Lia");
  expect(hud().querySelector('[aria-label="Mapa do combate com 2 fichas"]')).toBeTruthy();
  await act(async () => [...hud().querySelectorAll("button")].find((b) => b.textContent === "Serpe").click());
  await act(async () => new Promise((r) => setTimeout(r, 50)));
  expect(hud().parentElement.nextElementSibling?.textContent).toContain("Serpe");
  await act(async () => hud().querySelector('[aria-label="Dano ou cura em Serpe"]').click());
  expect(document.querySelector('[role="dialog"]')).toBeTruthy();
  await act(async () => setCombatView({ hud: false }));
  expect(hud()).toBeNull();
  await act(async () => root.unmount());
});
