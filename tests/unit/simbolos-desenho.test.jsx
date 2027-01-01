import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import SymbolSigil from "../../src/components/player/spells/SymbolSigil";
import { SYMBOL_GLYPHS } from "../../src/libs/symbolGlyphs";
import { CUSTOM_SYMBOL, SYMBOLS } from "../../src/libs/symbolSigils";

describe("símbolo no círculo ritual", () => {
  it("todos têm desenho próprio; um ponto por opção, e nada em volta nos pequenos", () => {
    const all = [...Object.values(SYMBOLS), CUSTOM_SYMBOL];
    expect(new Set(all.map((m) => SYMBOL_GLYPHS[m.glyph])).size).toBe(all.length);
    for (const meta of all) {
      const big = renderToStaticMarkup(<SymbolSigil meta={meta} size={120} choice={0} draw />);
      const small = renderToStaticMarkup(<SymbolSigil meta={meta} size={30} choice={0} />);
      expect(big).not.toMatch(/NaN|undefined/);
      expect(big).toContain(`d="${SYMBOL_GLYPHS[meta.glyph]}"`);
      expect((big.match(/<title>/g) || []).length).toBe(meta.options?.length || 0);
      expect((big.match(/r="3.2"/g) || []).length).toBe(meta.options ? 1 : 0);
      expect((small.match(/<circle/g) || []).length).toBe(2);
    }
  });
});
