// @vitest-environment happy-dom
import React, { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { newPlayer } from "../../src/libs/newPlayer";

const sent = vi.hoisted(() => []);
const sheet = vi.hoisted(() => ({ now: null }));
vi.mock("../../src/hooks/useAutoSave", () => ({ useAutoSave: (_r, _s, draft, setDraft) => useEffect(() => { if (!draft) setDraft(sheet.now); }, []) }));
vi.mock("@local-db/hooks-firestore", async (real) => ({ ...(await real()), useDocumentData: () => [undefined, false], useCollectionData: () => [[], false] }));
vi.mock("@local-db/battles", async (real) => ({ ...(await real()), sendAction: async (_to, a) => void sent.push(a) }));
const { default: BattleHud } = await import("../../src/components/battle/BattleHud");
const { roundState } = await import("../../src/components/battle/RoundPanel");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
delete Element.prototype.animate;
Element.prototype.scrollIntoView ??= () => {};
const spell = (name, mp) => ({ spellType: "default", name, mp, maxTargets: 1, isOffensive: true, attr1: "insight", attr2: "willpower", description: "", targetDesc: "", duration: "" });

it("mostra as ações do personagem, com o PM que falta, prepara o feitiço e abre as outras", async () => {
  const p = typeof newPlayer === "function" ? newPlayer({ uid: "u", name: "Lia" }) : structuredClone(newPlayer);
  sheet.now = { ...p, id: "a", name: "Lia", classes: [{ name: "Elementalist", lvl: 5, skills: [], spells: [spell("Labareda", 10), spell("Nevasca", 40)] }], stats: { ...p.stats, hp: { max: 60, current: 45 }, mp: { max: 55, current: 28 } } };
  const chars = new Map([["a", { id: "a", name: "Lia", info: {} }]]);
  const battle = { round: 1, side: "pc", openedAt: 7, roundAt: 9, clocks: [], log: [], actions: [], turn: { pc: "a" }, party: [{ id: "a", mine: true, state: {} }], npcs: [{ key: "n1", name: "Serpe", state: "ok" }] };
  const { allies, enemies } = roundState(battle, chars);
  localStorage.setItem("aniq.plan.7.a", JSON.stringify({ title: "Subir na torre", targets: [] }));
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<MemoryRouter><BattleHud battle={battle} chars={chars} data={new Map([["pc:a", battle.party[0]], ["n1", battle.npcs[0]]])} allies={allies} enemies={enemies} mine={battle.party} view={{}} bref="g~e" groupId="g" onOpen={() => {}} onFull={() => {}} sideText="" /></MemoryRouter>));
  const find = (l) => document.body.querySelector(`[aria-label^="${l}"]`);
  expect(sent.map((a) => a.title)).toEqual(["Subir na torre"]); // a ação planejada vai mesmo sem abrir a lateral
  expect(find("Preparar Nevasca").getAttribute("aria-label")).toContain("faltam 12");
  expect(box.textContent).toContain("Encerrar turno");
  await act(async () => find("Preparar Labareda").click());
  expect(document.body.textContent).toContain("Lançar e rolar");
  expect(find("Preparar Nevasca")).toBeNull();
  await act(async () => [...document.body.querySelectorAll("button")].find((b) => /Cancelar|Fechar/.test(`${b.getAttribute("aria-label")} ${b.textContent}`)).click());
  expect(find("Preparar Nevasca")).toBeTruthy();
  await act(async () => [...box.querySelectorAll("button")].find((b) => b.textContent === "Todas").click());
  expect(document.querySelector('[role="dialog"]').textContent).toContain("Ações de Lia");
  await act(async () => root.unmount());
});
