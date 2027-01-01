// @vitest-environment happy-dom
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";

const calls = [];
const table = { wiki: [], maps: [{ id: "a1", name: "Porto Velho", desc: "Cidade no mar.", revealed: true, image: "data:image/png;base64,x", party: { x: 0.5, y: 0.5 }, markers: [{ id: "m1", x: 0.1, y: 0.1, label: "Farol", kind: "place", note: "", revealed: true }] }] };
vi.mock("@local-db/table", () => ({ useTable: () => table, addMap: vi.fn(), setMap: (...a) => (calls.push(a), Promise.resolve()), removeMap: vi.fn() }));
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

test("no mapa: busca, tipos à vista e desfazer", async () => {
  table.maps[0].markers = [{ id: "m1", x: 0.1, y: 0.1, label: "Farol", kind: "place", note: "", revealed: true }, { id: "m2", x: 0.4, y: 0.4, label: "Covil do Dragão", kind: "danger", note: "", revealed: false }];
  Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", { configurable: true, get: () => 100 });
  Object.defineProperty(HTMLImageElement.prototype, "naturalHeight", { configurable: true, get: () => 100 });
  const el = document.body.appendChild(document.createElement("div"));
  root = createRoot(el);
  const view = () => root.render(<MemoryRouter initialEntries={["/?mapa=a1"]}><WorldMaps group={{ id: "g", isOwner: true }} /></MemoryRouter>);
  act(view);
  const by = (l) => document.querySelector(`[aria-label="${l}"]`);
  await act(async () => document.querySelector('img[alt="Porto Velho"]').dispatchEvent(new Event("load", { bubbles: true })));
  expect(by("Covil do Dragão (Perigo), escondido")).not.toBeNull();
  act(() => by("Buscar e filtrar marcadores").click());
  act(() => by("Perigo: 1").click());
  expect(by("Covil do Dragão (Perigo), escondido")).toBeNull();
  act(() => by("Perigo: 1").click());
  const list = () => by("Marcadores do mapa");
  const input = by("Buscar marcador");
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "dragao");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(list().textContent).toContain("Covil do Dragão");
  expect(list().textContent).not.toContain("Farol");
  // Revela o Covil e desfaz.
  act(() => list().querySelector("li button").click());
  const reveal = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "Revelar");
  expect(by("Desfazer").disabled).toBe(true);
  act(() => reveal.click());
  const sent = calls.at(-1)[2].markers;
  expect(sent.find((k) => k.id === "m2").revealed).toBe(true);
  table.maps[0] = { ...table.maps[0], markers: sent };
  act(view);
  act(() => by("Desfazer").click());
  expect(calls.at(-1)[2].markers.find((k) => k.id === "m2").revealed).toBe(false);
  expect(calls.at(-1)[2]).not.toHaveProperty("party");
});
