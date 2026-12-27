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
