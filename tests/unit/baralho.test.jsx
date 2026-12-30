import { describe, expect, it } from "vitest";
import { possibleSets } from "../../src/components/player/spells/SpellDeck";

const c = (suit, value) => ({ isJoker: false, suit, value });

describe("conjuntos do Carteador", () => {
  it("o melhor conjunto vem primeiro e o curinga assume valor", () => {
    const found = possibleSets([c("Fire", 1), c("Fire", 2), c("Fire", 3), { isJoker: true }]);
    expect(found.map((s) => s.id)).toEqual(["magicFlush", "blindingFlush"]);
    expect(found[0].cards[3]).toMatchObject({ isJoker: true, suit: "Fire", value: 4 });
  });
  it("cartas soltas não formam conjunto", () => {
    expect(possibleSets([c("Fire", 1), c("Ice", 5)])).toEqual([]);
  });
});
