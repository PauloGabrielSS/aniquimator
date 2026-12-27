import { describe, expect, it } from "vitest";
import { battleSnapshot } from "@/libs/liveBattle";

const enc = (board) => ({ party: [{ id: "a", groupId: "g" }, { id: "b", groupId: "outra" }], look: { bg: "data:image/png;base64,AAAA" }, board });
const snap = (board) => battleSnapshot(enc(board), [], { groupId: "g", title: "Ponte" });

describe("mapa temporário do combate", () => {
  it("não vai para os jogadores enquanto o mestre não mostra", () => {
    expect(snap({ shown: false, pins: [{ k: "pc:a", x: 10, y: 20 }] }).board).toBeUndefined();
    expect(snap(undefined).board).toBeUndefined();
  });
  it("manda só as fichas que os jogadores veem e o fundo do combate como sinal", () => {
    const b = snap({ shown: true, bg: "combat", pins: [{ k: "pc:a", x: 10, y: 20 }, { k: "pc:b", x: 50, y: 50 }, { k: "npc-oculto", x: 1, y: 1 }] }).board;
    expect(b).toEqual({ bg: "combat", pins: [{ k: "pc:a", x: 10, y: 20 }] });
  });
  it("só aceita link https como fundo", () => {
    expect(snap({ shown: true, bg: "url", url: "http://x.test/a.png", pins: [] }).board.bg).toBe("none");
    expect(snap({ shown: true, bg: "url", url: "https://x.test/a.png", pins: [] }).board).toEqual({ bg: "url", url: "https://x.test/a.png", pins: [] });
  });
});

describe("campo do combate: zonas ou mapa", () => {
  const withZones = (fieldMode, board) => battleSnapshot({ ...enc(board), zones: [{ id: "z1", name: "Ponte", tokens: ["pc:a"] }], fieldMode }, [], { groupId: "g", title: "Ponte" });
  const board = { shown: true, bg: "none", pins: [{ k: "pc:a", x: 10, y: 20 }] };
  it("no modo zonas só as zonas vão para a mesa", () => {
    const s = withZones("zones", board);
    expect(s.board).toBeUndefined();
    expect(s.zones).toHaveLength(1);
  });
  it("no modo mapa só o mapa vai para a mesa", () => {
    const s = withZones("board", board);
    expect(s.zones).toBeUndefined();
    expect(s.board.pins).toHaveLength(1);
  });
  it("sem escolha, quem tem zonas fica nas zonas", () => {
    expect(withZones(undefined, board).board).toBeUndefined();
  });
});

describe("enquadramento da imagem do mapa", () => {
  it("vai para a mesa só com um fundo e valores conferidos", () => {
    const b = snap({ shown: true, bg: "combat", pins: [], img: { zoom: 9, rot: 90, flipX: true } }).board;
    expect(b.img).toEqual({ fit: "cover", x: 50, y: 50, zoom: 4, rot: 90, flipX: true, flipY: false });
    expect(snap({ shown: true, bg: "none", pins: [], img: { zoom: 2 } }).board.img).toBeUndefined();
    expect(snap({ shown: true, bg: "combat", pins: [], img: { zoom: 1 } }).board.img).toBeUndefined();
  });
});
