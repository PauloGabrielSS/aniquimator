// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { TooltipProvider } from "../../src/components/ui/tooltip";

const db = vi.hoisted(() => ({ saved: [], user: { uid: "u" }, groups: [{ id: "g", name: "Mesa", isOwner: true, members: [], characters: [] }], none: [] }));
vi.mock("@local-db/hooks-firestore", async (real) => ({ ...(await real()), useDocumentData: () => [undefined, false], useCollectionData: () => [db.none, false] }));
vi.mock("@local-db/hooks-auth", async (real) => ({ ...(await real()), useAuthState: () => [db.user, false] }));
vi.mock("@local-db/firestore", async (real) => ({ ...(await real()), addDoc: async (_c, d) => (db.saved.push(d), { id: "novo" }) }));
vi.mock("@local-db/groups", async (real) => ({ ...(await real()), useGroups: () => ({ groups: db.groups, loaded: true }) }));
vi.mock("@local-db/battles", async (real) => ({ ...(await real()), useGroupBattles: () => ({ battles: db.none, loaded: true }), useLiveBattles: () => db.none }));
vi.mock("../../src/components/Layout", () => ({ default: ({ children }) => <div>{children}</div> }));
const { default: Encounters } = await import("../../src/routes/combat/combatSimulatorEncounters");
const { default: GroupBattles } = await import("../../src/routes/groups/GroupBattles");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {} });
const put = async (node) => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<TooltipProvider><MemoryRouter>{node}</MemoryRouter></TooltipProvider>));
  return { box, close: () => act(async () => (root.unmount(), box.remove())) };
};
const button = (el, text) => [...el.querySelectorAll("button")].find((b) => b.textContent.trim() === text);

it("na aba Combate só dá para criar simulação, com as configurações dentro da criação", async () => {
  const { box, close } = await put(<Encounters />);
  expect(button(box, "Configurações")).toBeUndefined();
  expect(button(box, "Criar encontro")).toBeUndefined();
  await act(async () => button(box, "Criar simulação").click());
  const dialog = document.querySelector('[role="dialog"]');
  expect(dialog.textContent).not.toContain("O que a mesa vê");
  await act(async () => [...dialog.querySelectorAll("button[aria-expanded]")].find((b) => b.textContent.includes("Configurações do combate")).click());
  expect(dialog.textContent).toContain("Salvar sozinho");
  const name = dialog.querySelector("input");
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(name, "Teste");
    name.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => dialog.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  expect(db.saved[0]).toMatchObject({ name: "Teste", simulation: true });
  expect(db.saved[0].liveDefaults).toBeUndefined();
  await close();
});

it("na mesa, o mestre cria combates e abre as configurações; o jogador não", async () => {
  const { box, close } = await put(<GroupBattles group={db.groups[0]} nameOf={() => ""} />);
  expect(button(box, "Criar combate")).toBeTruthy();
  await act(async () => button(box, "Configurações").click());
  expect(document.querySelector('[role="dialog"]').textContent).toContain("Configurações do combate");
  await close();
  const player = await put(<GroupBattles group={{ ...db.groups[0], isOwner: false }} nameOf={() => ""} />);
  expect(button(player.box, "Configurações")).toBeUndefined();
  await player.close();
});
