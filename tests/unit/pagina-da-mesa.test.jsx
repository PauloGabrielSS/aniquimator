// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "../../src/components/ui/tooltip";
import { newPlayer } from "../../src/libs/newPlayer";

const db = vi.hoisted(() => ({ user: { uid: "u" }, group: null, battles: [], sheets: [], none: [] }));
vi.mock("@local-db/hooks-firestore", async (real) => ({ ...(await real()), useDocumentData: () => [undefined, false], useCollectionData: () => [db.sheets, false] }));
vi.mock("@local-db/hooks-auth", async (real) => ({ ...(await real()), useAuthState: () => [db.user, false] }));
vi.mock("@local-db/groups", async (real) => ({ ...(await real()), GROUPS_AVAILABLE: true, useGroup: () => ({ group: db.group, loaded: true }), useGroups: () => ({ groups: [db.group], loaded: true }), useGroupPresence: () => null }));
vi.mock("@local-db/battles", async (real) => ({ ...(await real()), useGroupBattles: () => ({ battles: db.battles, loaded: true }), useLiveBattles: () => db.none, useBattleOf: () => undefined }));
vi.mock("@/ThemeContext", async (real) => ({ ...(await real()), useGroupTheme() {}, useThemeContext: () => ({}) }));
vi.mock("../../src/components/Layout", () => ({ default: ({ children }) => <div>{children}</div> }));
const { default: GroupPage } = await import("../../src/routes/groups/GroupPage");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {} });
let where;
const Spy = () => ((where = useLocation()), null);
const put = async (path) => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<TooltipProvider><MemoryRouter initialEntries={[path]}><Spy /><Routes><Route path="/groups/:groupId" element={<GroupPage />} /><Route path="*" element={null} /></Routes></MemoryRouter></TooltipProvider>));
  return { box, close: () => act(async () => (root.unmount(), box.remove())) };
};
const button = (el, text) => [...el.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(text));
const tabs = (el) => [...el.querySelector('[role="tablist"]').querySelectorAll('[role="tab"]')].map((t) => t.textContent.trim());
const mesa = (isOwner) => ({ id: "g", name: "Mesa", isOwner, ownerUid: isOwner ? "u" : "m", members: [{ uid: "u", name: "Ana" }, { uid: "m", name: "Mestre", role: "master" }], characters: [], effects: [], npcs: [], invites: [], features: {}, rules: {}, links: [] });
const battle = (own) => ({ id: "e1", title: "Emboscada", round: 3, openedAt: Date.now(), own, party: ["c1"], npcs: 1, watchers: 0, turn: { pc: "c1" }, map: { src: "https://x.test/m.png", pins: [{ k: "pc:c1", x: 50, y: 50 }, { k: "n1", x: 20, y: 20 }] }, faces: { n1: { name: "Serpe" } } });

beforeEach(() => {
  db.battles = [];
  db.sheets = [{ ...newPlayer({ uid: "m", name: "Kaito" }), id: "c1", name: "Kaito", uid: "m", groups: ["g"] }];
});

it("o mestre tem quatro abas, as ferramentas na Mesa e os números em cada personagem", async () => {
  db.group = mesa(true);
  const { box, close } = await put("/groups/g");
  expect(tabs(box)).toEqual(["Mesa", "Preparar", "Mundo", "Chat"]);
  for (const t of ["Pedir teste", "Relógio", "Mostrar à mesa", "Encerrar", "Criar cenário", "Combates", "Telas", "Membros e ajustes"]) expect(button(box, t), t).toBeTruthy();
  expect(box.textContent).toContain("D. Mágica");
  await act(async () => button(box, "Relógio").click());
  expect(box.querySelector('[aria-label="Nome do relógio"]')).toBeTruthy();
  await close();
});

it("o combate aberto aparece no alto com a prévia do mapa e leva à tela certa", async () => {
  for (const own of [true, false]) {
    db.group = mesa(own);
    db.battles = [battle(own)];
    const { box, close } = await put("/groups/g");
    const hero = box.querySelector('[aria-label="Agora na mesa"]');
    expect(hero.textContent).toContain("rodada 3");
    expect(hero.textContent).toContain("Vez de Kaito");
    expect(hero.querySelector('img[src="https://x.test/m.png"]')).toBeTruthy();
    await act(async () => button(hero, own ? "Voltar ao combate" : "Entrar no combate").click());
    expect(where.pathname).toMatch(own ? /^\/combat-sim\/e1$/ : /e1/);
    await close();
  }
});

it("o jogador tem três abas, sem ferramentas; combates e membros abrem com a volta", async () => {
  db.group = mesa(false);
  const { box, close } = await put("/groups/g");
  expect(tabs(box)).toEqual(["Mesa", "Mundo", "Chat"]);
  expect(button(box, "Pedir teste")).toBeUndefined();
  expect(box.querySelector('[aria-label="Agora na mesa"]')).toBeNull();
  await act(async () => button(box, "Membros").click());
  expect(where.search).toBe("?aba=membros");
  await act(async () => button(box, "Voltar à mesa").click());
  expect(where.search).toBe("");
  await close();
  const other = await put("/groups/g?aba=combates");
  expect(button(other.box, "Voltar à mesa")).toBeTruthy();
  expect(other.box.textContent).toContain("Encerrados");
  await other.close();
});

it("o endereço do antigo Painel abre a Mesa", async () => {
  db.group = mesa(true);
  const { box, close } = await put("/groups/g?aba=painel");
  expect(box.querySelector('[role="tab"][aria-selected="true"]').textContent).toContain("Mesa");
  await close();
});

it("o cenário fica no alto: combate na frente, e o novo começa com o mapa vazio", async () => {
  db.group = mesa(false);
  db.battles = [{ ...battle(false), id: "c", title: "Vila", calm: true, scenario: true, turn: undefined }];
  const { box, close } = await put("/groups/g");
  const hero = box.querySelector('[aria-label="Agora na mesa"]');
  expect(hero.textContent).toContain("Cenário da mesa");
  expect(hero.textContent).not.toContain("rodada");
  expect(button(hero, "Entrar no cenário")).toBeTruthy();
  await close();
  const { newScenario } = await import("../../src/routes/groups/Scenario");
  const { battleSnapshot } = await import("../../src/libs/liveBattle");
  const enc = newScenario({ uid: "u", groupId: "g", name: "Vila", url: "", characters: [{ id: "a" }, { id: "b", groupHidden: true }] });
  const snap = battleSnapshot(enc, [], enc.live);
  expect(snap).toMatchObject({ calm: true, scenario: true, title: "Vila", party: [{ id: "a" }] });
  expect(snap.board.pins).toEqual([]); // o mestre põe cada um
});

it("no celular, o Mundo abre as subabas num balão; no PC, são bolhas à vista", async () => {
  const real = window.matchMedia;
  db.group = mesa(true);
  const tap = (b) => act(async () => (b.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 })), b.click()));
  const balloon = () => document.querySelector('[role="dialog"][aria-label="Páginas de Mundo"]');
  const world = (box) => [...box.querySelectorAll('[role="tab"]')].find((b) => b.textContent.includes("Mundo"));
  window.matchMedia = (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  const { box, close } = await put("/groups/g");
  await tap(world(box));
  expect(where.search).toBe("?aba=npcs");
  expect(balloon()).toBeTruthy();
  await tap(button(balloon(), "Locais"));
  expect(where.search).toBe("?aba=mapas");
  expect(balloon()).toBeNull();
  expect(world(box).textContent).toContain("· Locais");
  await tap(world(box));
  expect(balloon()).toBeTruthy();
  await tap(world(box));
  expect(balloon()).toBeNull();
  window.matchMedia = (q) => ({ ...real.call(window, q), matches: true, addEventListener() {}, removeEventListener() {} });
  await tap(world(box));
  expect(balloon()).toBeNull();
  const nav = box.querySelector('nav[aria-label="Páginas de Mundo"]');
  await tap(button(nav, "Wiki"));
  expect(where.search).toBe("?aba=wiki");
  window.matchMedia = real;
  await close();
});
