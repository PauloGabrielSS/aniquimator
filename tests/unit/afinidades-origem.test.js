import { describe, expect, it } from "vitest";
import { affinityBreakdown, effectiveAffinities, originText, passives } from "../../src/libs/passives";

const shroud = { id: "1", title: "Mortalha Elemental (Fogo)" };

describe("afinidades com origem", () => {
  it("duas Resistências de fontes diferentes viram Imunidade", () => {
    const p = { affinities: { fire: "rs" }, selfEffects: [shroud] };
    expect(effectiveAffinities(p).fire).toBe("im");
    expect(originText(affinityBreakdown(p).fire.sources)).toBe("Ficha: Resistente + Mortalha Elemental: Resistente");
  });
  it("a mesma fonte não conta duas vezes", () => {
    expect(effectiveAffinities({ selfEffects: [shroud] }, [{ ...shroud, id: "2" }]).fire).toBe("rs");
  });
  it("Resistência não vira Absorção, e anula Vulnerabilidade", () => {
    expect(effectiveAffinities({ affinities: { fire: "im" }, selfEffects: [shroud] }).fire).toBe("im");
    expect(effectiveAffinities({ affinities: { fire: "vu" }, selfEffects: [shroud] }).fire).toBeUndefined();
  });
  it("feitiço sem tipo no título e dança pedem a escolha no cartão", () => {
    const p = { selfEffects: [{ id: "3", title: "Bastião Espiritual" }], classes: [{ name: "Dancer", spells: [{ activeDance: { name: "dance_yeti" } }] }] };
    expect(passives(p).list.filter((x) => x.choice)).toHaveLength(2);
    expect(effectiveAffinities(p)).toEqual({});
    const chosen = { ...p, passiveChoice: { "rs:Bastião Espiritual": "dark", "rs:dance_yeti": "type" } };
    expect(effectiveAffinities(chosen)).toEqual({ dark: "rs" });
    expect(passives(chosen).type.key).toBe("ice");
  });
});
