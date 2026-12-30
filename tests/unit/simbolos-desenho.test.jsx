import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import SymbolSigil from "../../src/components/player/spells/SymbolSigil";
import { CUSTOM_SYMBOL, SYMBOLS } from "../../src/libs/symbolSigils";

describe("símbolo pintado a pincel", () => {
  it("desenha todos, com os pontos de escolha só nos tamanhos grandes", () => {
    for (const meta of [...Object.values(SYMBOLS), CUSTOM_SYMBOL]) {
      const big = renderToStaticMarkup(<SymbolSigil meta={meta} size={120} choice={0} draw />);
      const small = renderToStaticMarkup(<SymbolSigil meta={meta} size={30} choice={0} />);
      expect(big).not.toContain("NaN");
      expect((big.match(/<title>/g) || []).length).toBe(meta.options?.length || 0);
      expect(small).not.toContain("<circle");
    }
  });
});
