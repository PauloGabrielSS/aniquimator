// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import BattleBoard from "../../src/components/combatSim/BattleBoard";
import { addScene, focusId, moveOnFocus, frameAll, listScenes, mapOn, movePin, placeAll, removeScene, renameScene, switchScene, tokenPx } from "../../src/libs/scenes";
import { battleSnapshot } from "../../src/libs/liveBattle";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
delete Element.prototype.animate;

describe("cenas do mapa", () => {
  const enc = { board: { shown: true, bg: "url", url: "https://x.test/a.png", pins: [{ k: "n1", x: 1, y: 2, s: 2 }] }, fieldMode: "board" };
  it("cria, troca, renomeia e exclui, sem perder nada de cada uma", () => {
    let e = { ...enc, ...addScene(enc, " Caverna ") };
    expect(listScenes(e).map((s) => [s.name, !!s.active, !!s.focus])).toEqual([["Cena 1", false, true], ["Caverna", true, false]]);
    expect(e.board).toMatchObject({ bg: "none", shown: true, pins: [] }); // começa vazia
    expect(mapOn(e)).toBe(true); // uma cena ainda vazia não tira a HUD
    e = { ...e, ...switchScene(e, "cena-1") };
    expect(e.board).toMatchObject({ url: "https://x.test/a.png", shown: true, pins: enc.board.pins });
    expect(e.scenes).toHaveLength(1);
    expect(e.scenes[0].shown).toBeUndefined();
    e = { ...e, ...renameScene(e, "cena-1", "Ponte") };
    e = { ...e, ...removeScene(e, "cena-1") }; // excluir a que está em foco passa o foco adiante
    expect([e.board.name, e.scenes.length, focusId(e)]).toEqual(["Caverna", 0, e.board.id]);
    expect(removeScene(e, e.board.id)).toEqual({}); // a única fica
  });
  it("a mesa só vê a cena em foco: abrir ou preparar outra não muda a tela dela", () => {
    const see = (e) => battleSnapshot({ party: [{ id: "a", groupId: "g" }], ...e }, [], { groupId: "g" }).board;
    let e = { ...enc, ...addScene(enc, "Segredo") };
    e = { ...e, board: { ...e.board, bg: "url", url: "https://x.test/secreta.png" } };
    expect(see(e).url).toBe("https://x.test/a.png");
    expect(JSON.stringify(see(e))).not.toContain("Segredo");
    e = { ...e, ...moveOnFocus(e, "pc:a", { x: 7, y: 8 }) }; // o jogador anda na cena que ele vê
    expect(see(e).pins).toEqual([{ k: "pc:a", x: 7, y: 8 }]);
    expect(e.board.pins).toEqual([]);
    e = { ...e, focus: e.board.id };
    expect(see(e).url).toBe("https://x.test/secreta.png");
  });
  it("sem nenhuma imagem, ou com o mapa escondido da mesa, a tela volta aos blocos", () => {
    expect(mapOn(enc)).toBe(true);
    expect(mapOn({ ...enc, board: { ...enc.board, shown: false } })).toBe(false);
    expect(mapOn({ ...enc, board: { ...enc.board, bg: "none" } })).toBe(false);
  });
  it("mover mantém o tamanho, e pôr todos não mexe em quem já está", () => {
    expect(movePin(enc.board.pins, "n1", { x: 9, y: 9 })).toEqual([{ k: "n1", x: 9, y: 9, s: 2 }]);
    const all = placeAll(enc.board.pins, [{ key: "n1", side: "npc" }, { key: "pc:a", side: "pc" }]);
    expect(all).toHaveLength(2);
    expect(all[0]).toEqual(enc.board.pins[0]);
  });
  it("o token cresce com o zoom, com um mínimo para tocar", () => {
    expect(tokenPx(1000, 1)).toBe(40);
    expect(tokenPx(1000, 2)).toBe(80);
    expect(tokenPx(1000, 1, 4, 2)).toBe(80);
    expect(tokenPx(300, 1)).toBe(26);
  });
});

it("enquadra todos os tokens na área livre, na folga que deixa o mapa maior", () => {
  const world = { w: 1600, h: 900 };
  const view = { width: 1400, height: 550 };
  const pins = [{ k: "a", x: 45, y: 25 }, { k: "b", x: 55, y: 75 }];
  const at = (c, p) => [c.x + (p.x / 100) * world.w * c.k, c.y + (p.y / 100) * world.h * c.k];
  const c = frameAll(pins, { focus: "a", view, world, minK: 0.6, areas: [{ top: 100, bottom: 235 }, { top: 100, bottom: 16, left: 500, right: 60 }] });
  for (const p of pins) {
    const [x, y] = at(c, p);
    expect(x).toBeGreaterThan(500);
    expect(y).toBeGreaterThan(100);
    expect(y).toBeLessThan(534);
  }
  // Espalhados demais para caber: fica na ficha em foco.
  const far = frameAll([{ k: "a", x: 2, y: 2 }, { k: "b", x: 98, y: 98 }], { focus: "a", view, world, minK: 0.6 });
  expect(at(far, { x: 2, y: 2 }).map(Math.round)).toEqual([700, 275]);
});

it("arrastar mexe no elemento e só guarda ao soltar, de onde foi pego", async () => {
  Element.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, right: 1000, bottom: 500, width: 1000, height: 500 });
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  const onChange = vi.fn();
  const renders = vi.fn();
  const Probe = () => (renders(), (<BattleBoard editable pins={[{ k: "a", x: 50, y: 50, s: 2 }, { k: "b", x: 10, y: 10 }]} tokens={[{ key: "a", name: "Lia", side: "pc" }, { key: "b", name: "Lobo", side: "npc" }]} onChange={onChange} />));
  await act(async () => root.render(<Probe />));
  const token = box.querySelector('[data-token="a"]');
  const fire = (type, x, y) => act(async () => token.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: "mouse", button: 0, clientX: x, clientY: y })));
  await fire("pointerdown", 505, 252); // pego fora do centro
  await fire("pointermove", 560, 280);
  await fire("pointermove", 605, 302);
  await act(async () => new Promise((r) => setTimeout(r, 40)));
  expect(token.style.transform).toContain("translate(100px, 50px)");
  expect(onChange).not.toHaveBeenCalled();
  await fire("pointerup", 605, 302);
  expect([token.style.left, token.style.top]).toEqual(["60%", "60%"]); // já no lugar, sem voltar
  await act(async () => new Promise((r) => setTimeout(r, 60)));
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls[0][0]).toContainEqual({ k: "a", x: 60, y: 60, s: 2 });
  await act(async () => root.unmount());
});
