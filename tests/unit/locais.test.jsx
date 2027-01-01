// @vitest-environment happy-dom
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";

const table = { wiki: [], maps: [{ id: "a1", name: "Porto Velho", desc: "Cidade no mar.", revealed: true, image: "data:image/png;base64,x", party: { x: 0.5, y: 0.5 }, markers: [{ id: "m1", x: 0.1, y: 0.1, label: "Farol", kind: "place", note: "", revealed: true }] }] };
vi.mock("@local-db/table", () => ({ useTable: () => table, addMap: vi.fn(), setMap: vi.fn(), removeMap: vi.fn() }));
vi.mock("../../src/components/npc/forms/NpcBasicsForm", () => ({ NativeSelect: () => null }));
const { default: WorldMaps } = await import("../../src/routes/groups/WorldMaps.jsx");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
afterEach(() => act(() => root.unmount()));

test("o local vira cartão e o mapa só abre ao entrar", () => {
  const el = document.body.appendChild(document.createElement("div"));
  root = createRoot(el);
  act(() => root.render(<MemoryRouter><WorldMaps group={{ id: "g", isOwner: true }} /></MemoryRouter>));
  expect(el.textContent).toContain("Porto Velho");
  expect(el.textContent).toContain("Cidade no mar.");
  expect(el.textContent).toContain("Grupo aqui");
  expect(document.querySelector('img[alt="Porto Velho"]')).toBeNull();
  act(() => [...el.querySelectorAll("button")].find((b) => b.textContent.includes("Abrir mapa")).click());
  expect(document.querySelector('img[alt="Porto Velho"]')).not.toBeNull();
  expect(document.querySelector('[aria-label="Aproximar"]')).not.toBeNull();
});
