// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import GroupNpcs from "../../src/routes/groups/GroupNpcs";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
delete Element.prototype.animate;
const npc = (id, more) => ({ id, name: `NPC ${id}`, status: "alive", shown: true, ...more });
const npcs = [npc("a", { img: "/a.png", note: "Dono da taverna" }), npc("b", { img: "/b.png", status: "dead" }), npc("c", { shown: false })];

async function open(group) {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<MemoryRouter><GroupNpcs group={{ id: "g", npcs, effects: [], ...group }} me="u" onRemoveEffect={() => {}} /></MemoryRouter>));
  await act(async () => box.querySelector('[aria-label="Galeria"]').click());
  return { box, close: () => act(async () => (root.unmount(), box.remove())) };
}

it("galeria: foco desfoca os outros, e o toque abre a carta do NPC", async () => {
  const { box, close } = await open({ isOwner: false });
  expect(localStorage.getItem("aniq.groupNpcs.view")).toBe("gallery");
  const [a, b] = ["a", "b"].map((x) => box.querySelector(`[aria-label="Ver NPC ${x}"]`));
  await act(async () => a.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" })));
  expect(b.className).toContain("blur-sm");
  expect(a.className).not.toContain("blur-sm");
  await act(async () => a.click());
  const dialog = document.querySelector('[role="dialog"]');
  expect(dialog.textContent).toContain("Dono da taverna");
  expect(dialog.querySelector('[aria-label^="Situação de"]')).toBeNull(); // controles são do mestre
  await close();
});

it("galeria: o mestre tem os controles na carta, com ou sem foto", async () => {
  const { box, close } = await open({ isOwner: true });
  await act(async () => box.querySelector('[aria-label="Ver NPC c"]').click());
  const dialog = document.querySelector('[role="dialog"]');
  expect(dialog.querySelector('[aria-label="Situação de NPC c"]')).toBeTruthy();
  expect(dialog.textContent).toContain("Mostrar");
  await close();
});
