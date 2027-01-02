import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ELEMENT_SHAPE, SPELL_SHAPE, SPELL_TILE, SpellTile, spellTileColor } from "../../src/libs/spellIcons";
import { DAMAGE_TYPES } from "../../src/libs/damageTypes";

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

describe("quadradinho do feitiço", () => {
  it("dá o formato da classe: flor de lótus no Espiritualista, engrenagem nas Magisferas, eclipse no Entropista", () => {
    const html = (cls) => renderToStaticMarkup(<SpellTile cls={cls} spell={{ name: "Cura" }} targets={3} />);
    expect(html("Spiritist")).toContain(SPELL_SHAPE.Spiritist.d);
    expect(html("Categoria própria")).toContain("bg-[var(--tile)]");
    expect(html("Entropist")).toContain(SPELL_SHAPE.Entropist.d);
    expect(html("Entropist")).toContain("var(--spell)_20%");
    expect(html("Chimerist")).toContain(SPELL_SHAPE.Chimerist.d);
    // O fundo é maior que a caixa: sem isto, o reset dos SVGs o tira do centro.
    expect(html("Tinkerer")).toContain("max-w-none");
    expect(html("Tinkerer")).toContain(SPELL_SHAPE.Tinkerer.d);
    expect(SPELL_SHAPE.Tinkerer.d).not.toContain("NaN");
    expect(html("Spiritist")).toContain("Até 3 alvos");
  });
  it("tem cor para todo tipo de dano, com contraste para o desenho branco", () => {
    for (const { key } of DAMAGE_TYPES) expect(1.05 / (lum(SPELL_TILE[key]) + 0.05), key).toBeGreaterThan(3);
  });
  it("no Elementalista, o fundo tem a forma do elemento", () => {
    const html = (spell) => renderToStaticMarkup(<SpellTile cls="Elementalist" spell={spell} />);
    for (const { key } of DAMAGE_TYPES) {
      expect(ELEMENT_SHAPE[key].d, key).not.toContain("NaN");
      expect(html({ damageType: key }), key).toContain(ELEMENT_SHAPE[key].d);
    }
    expect(html({ description: "O alvo fica invisível." })).toContain(ELEMENT_SHAPE.none.d);
  });
  it("usa o tipo escolhido, o do texto, ou o vermelho dos ofensivos", () => {
    expect(spellTileColor({ damageType: "ice" })).toBe(SPELL_TILE.ice);
    expect(spellTileColor({ description: "Causa 15 de dano de fogo.", isOffensive: true })).toBe(SPELL_TILE.fire);
    expect(spellTileColor({ description: "O alvo fica Lento.", isOffensive: true })).toBe("#b52a2a");
    expect(spellTileColor({ description: "Recupera 40 PV." })).toBeNull();
  });
});
