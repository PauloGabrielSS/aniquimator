import { describe, expect, it } from "vitest";
import { buildSky, layoutSky, normName } from "@/libs/bondsGraph";

const kaito = { id: "k", uid: "u1", name: "Kaito", bonds: [{ name: "nerea", admiration: true, loyality: true }, { name: "Rainha Isa", hatred: true }, { name: "Estranho", mistrust: true }] };
const nerea = { id: "n", uid: "u2", name: "Nerea", info: { bonds: [{ name: "Kaito", affection: true }] } };

describe("céu de Laços", () => {
  it("liga pelo nome, sem ligar maiúsculas nem acentos", () => {
    expect(normName("  Ânima  Rosa ")).toBe("anima rosa");
    const sky = buildSky([kaito, nerea], [{ id: "q", name: "Rainha Isa" }]);
    expect(sky.nodes.map((n) => n.id).sort()).toEqual(["loose:estranho", "npc:q", "pc:k", "pc:n"]);
    expect(sky.links.find((l) => l.from === "pc:k" && l.to === "pc:n").feelings.map((f) => f.key)).toEqual(["admiration", "loyality"]);
    expect(sky.links.find((l) => l.to === "npc:q").feelings[0].dark).toBe(true);
  });
  it("lê a ficha inteira (info.bonds) e ignora Laço consigo mesmo e sem nome", () => {
    const sky = buildSky([{ id: "a", name: "Ana", info: { bonds: [{ name: "ana", affection: true }, { name: "" }] } }]);
    expect(sky.links).toEqual([]);
  });
  it("dá posição a todas as estrelas dentro do quadro", () => {
    const sky = buildSky([kaito, nerea], [{ id: "q", name: "Rainha Isa" }]);
    const pos = layoutSky(sky.nodes, 800, 520);
    for (const n of sky.nodes) {
      expect(pos[n.id].x).toBeGreaterThan(0);
      expect(pos[n.id].x).toBeLessThan(800);
      expect(pos[n.id].y).toBeGreaterThan(0);
      expect(pos[n.id].y).toBeLessThan(520);
    }
  });
});
